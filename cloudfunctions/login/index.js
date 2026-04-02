'use strict'
/**
 * 微信登录云函数
 * 流程: wx.login() → openid → Supabase generateLink → verifyOtp → session
 *
 * 优化: Supabase 客户端在模块级初始化，warm start 可复用；
 *       老用户跳过 createUser，减少一次网络请求。
 */

const nodeFetch = require('node-fetch')
if (!globalThis.fetch)    globalThis.fetch = nodeFetch
if (!globalThis.Headers)  globalThis.Headers = nodeFetch.Headers
if (!globalThis.Request)  globalThis.Request = nodeFetch.Request
if (!globalThis.Response) globalThis.Response = nodeFetch.Response

const cloud = require('wx-server-sdk')
const { createClient } = require('@supabase/supabase-js')
const config = require('./config.json')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SUPABASE_URL = process.env.SUPABASE_URL || config.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || config.SUPABASE_SERVICE_KEY

// 模块级初始化，warm start 直接复用
const supabaseAdmin = (SUPABASE_URL && SUPABASE_SERVICE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null

exports.main = async (event) => {
  try {
    if (!supabaseAdmin) {
      return { error: '服务端配置缺失，请联系管理员' }
    }

    const wxContext = cloud.getWXContext()
    console.log('[login] wxContext keys:', Object.keys(wxContext || {}))
    const openid = wxContext.OPENID || wxContext.FROM_OPENID
    if (!openid || typeof openid !== 'string' || openid.length < 10) {
      console.error('[login] openid 无效:', openid, 'wxContext:', JSON.stringify(wxContext))
      return { error: '微信授权信息获取失败，请退出小程序后重新打开' }
    }

    const email = `wx_${openid}@wuji.internal`

    // 1. 先尝试 generateLink（老用户直接成功，省掉 createUser 请求）
    let linkData
    const { data: ld1, error: linkErr1 } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    })

    if (linkErr1) {
      // 用户不存在 → 注册后重试
      const { error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { wechat_openid: openid },
      })
      if (createErr) {
        const msg = (createErr.message || '').toLowerCase()
        const isExisting = msg.includes('already') || msg.includes('registered') || msg.includes('exists')
        if (!isExisting) {
          console.error('[login] createUser error:', createErr)
          return { error: '创建账户失败: ' + createErr.message }
        }
      }
      const { data: ld2, error: linkErr2 } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      })
      if (linkErr2) {
        console.error('[login] generateLink retry error:', linkErr2)
        return { error: '认证失败，请重试' }
      }
      linkData = ld2
    } else {
      linkData = ld1
    }

    const userId = linkData.user?.id

    // 2. verifyOtp 换 session + upsert profile 并行执行
    const profilePayload = { id: userId, wechat_openid: openid }
    if (event.displayName) profilePayload.display_name = event.displayName

    const now = new Date().toISOString()
    const trialEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString()

    const [verifyResult, profileResult] = await Promise.all([
      supabaseAdmin.auth.verifyOtp({
        token_hash: linkData.properties.hashed_token,
        type: 'email',
      }),
      supabaseAdmin
        .from('profiles')
        .upsert(profilePayload, { onConflict: 'id', ignoreDuplicates: false })
        .select()
        .single(),
    ])

    // 确保会员记录存在（新用户自动创建试用期）
    const { data: existingMembership } = await supabaseAdmin
      .from('user_memberships')
      .select('id')
      .eq('user_id', userId)
      .single()

    if (!existingMembership) {
      const { error: memErr } = await supabaseAdmin.from('user_memberships').insert({
        user_id: userId,
        plan_type: 'trial',
        trial_start_at: now,
        trial_end_at: trialEnd,
        ai_ocr_used_count: 0,
        ai_ocr_reset_at: nextMonth,
      })
      if (memErr) {
        console.error('[login] 创建会员记录失败:', JSON.stringify(memErr))
      } else {
        console.log('[login] 新用户会员试用记录已创建, trial_end:', trialEnd)
      }
    }

    if (verifyResult.error || !verifyResult.data.session) {
      console.error('[login] verifyOtp error:', verifyResult.error)
      return { error: '登录验证失败，请重试' }
    }

    return {
      access_token: verifyResult.data.session.access_token,
      refresh_token: verifyResult.data.session.refresh_token,
      user: { id: userId, wechat_openid: openid },
      profile: profileResult.data,
    }
  } catch (err) {
    console.error('[login] unexpected error:', err)
    return { error: '登录服务暂时不可用: ' + (err.message || String(err)) }
  }
}
