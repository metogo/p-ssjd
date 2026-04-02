'use strict'
/**
 * 微信支付回调云函数
 * 接收微信支付结果通知 → 验签解密 → 更新订单 + 会员状态
 */

const nodeFetch = require('node-fetch')
if (!globalThis.fetch)    globalThis.fetch = nodeFetch
if (!globalThis.Headers)  globalThis.Headers = nodeFetch.Headers
if (!globalThis.Request)  globalThis.Request = nodeFetch.Request
if (!globalThis.Response) globalThis.Response = nodeFetch.Response

const cloud = require('wx-server-sdk')
const { createClient } = require('@supabase/supabase-js')
const crypto = require('crypto')
const config = require('./config.json')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SUPABASE_URL = process.env.SUPABASE_URL || config.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || config.SUPABASE_SERVICE_KEY
const WX_MCH_API_KEY_V3 = process.env.WX_MCH_API_KEY_V3 || config.WX_MCH_API_KEY_V3

const supabaseAdmin = (SUPABASE_URL && SUPABASE_SERVICE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null

exports.main = async (event) => {
  try {
    if (!supabaseAdmin) return { code: 'FAIL', message: '服务端配置缺失' }

    const resource = event.resource
    if (!resource || !resource.ciphertext) {
      return { code: 'FAIL', message: '无效的通知数据' }
    }

    if (!WX_MCH_API_KEY_V3) {
      console.error('[pay-notify] WX_MCH_API_KEY_V3 未配置')
      return { code: 'FAIL', message: '解密密钥未配置' }
    }

    const decrypted = decryptResource(resource)
    if (!decrypted) return { code: 'FAIL', message: '解密失败' }

    const tradeState = decrypted.trade_state
    const transactionId = decrypted.transaction_id
    const outTradeNo = decrypted.out_trade_no

    if (tradeState !== 'SUCCESS') {
      console.log('[pay-notify] 非成功状态:', tradeState)
      return { code: 'SUCCESS', message: '已收到' }
    }

    // 通过 out_trade_no 查找订单
    const { data: order } = await supabaseAdmin
      .from('payment_orders')
      .select('*')
      .eq('out_trade_no', outTradeNo)
      .single()

    if (!order) {
      console.error('[pay-notify] 找不到订单, out_trade_no:', outTradeNo)
      return { code: 'SUCCESS', message: '订单不存在' }
    }

    if (order.status === 'paid') {
      return { code: 'SUCCESS', message: '已处理' }
    }

    // 验证金额一致性
    if (decrypted.amount && decrypted.amount.total !== order.amount_cents) {
      console.error('[pay-notify] 金额不一致! 订单:', order.amount_cents, '微信:', decrypted.amount.total)
      return { code: 'FAIL', message: '金额不一致' }
    }

    const now = new Date().toISOString()

    // 原子更新订单状态（仅 pending → paid，防止与 verify-payment 并发重复处理）
    const { data: updatedRows } = await supabaseAdmin
      .from('payment_orders')
      .update({
        status: 'paid',
        wx_transaction_id: transactionId,
        wx_pay_time: now,
        updated_at: now,
      })
      .eq('id', order.id)
      .eq('status', 'pending')
      .select('id')

    if (!updatedRows || updatedRows.length === 0) {
      console.log('[pay-notify] 订单已被其他流程处理:', order.id)
      return { code: 'SUCCESS', message: '已处理' }
    }

    const memberUpdates = {
      plan_type: order.plan_type,
      paid_at: now,
      wx_transaction_id: transactionId,
      expires_at: null,
      updated_at: now,
    }

    const { error: memErr } = await supabaseAdmin
      .from('user_memberships')
      .update(memberUpdates)
      .eq('user_id', order.user_id)

    if (memErr) {
      console.error('[pay-notify] 会员激活失败:', memErr)
      return { code: 'FAIL', message: '会员激活失败' }
    }

    // 原子递增优惠码使用次数（带 max_uses 保护）
    if (order.promo_code_id) {
      try {
        const { data: incremented } = await supabaseAdmin.rpc('increment_promo_used_count', {
          promo_id: order.promo_code_id,
        })
        if (incremented === false) {
          console.warn('[pay-notify] 优惠码已达使用上限:', order.promo_code_id)
        }
      } catch (e) {
        console.warn('[pay-notify] 优惠码计数更新失败:', e.message)
      }
    }

    console.log('[pay-notify] 会员状态已更新:', order.user_id, order.plan_type)
    return { code: 'SUCCESS', message: '成功' }
  } catch (err) {
    console.error('[pay-notify] error:', err)
    return { code: 'FAIL', message: err.message || '处理失败' }
  }
}

function decryptResource(resource) {
  try {
    const { nonce, ciphertext, associated_data } = resource
    const key = Buffer.from(WX_MCH_API_KEY_V3, 'utf-8')
    const iv = Buffer.from(nonce, 'utf-8')
    const encrypted = Buffer.from(ciphertext, 'base64')

    const authTag = encrypted.slice(-16)
    const data = encrypted.slice(0, -16)

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)
    if (associated_data) decipher.setAAD(Buffer.from(associated_data, 'utf-8'))

    const decrypted = Buffer.concat([decipher.update(data), decipher.final()])
    return JSON.parse(decrypted.toString('utf-8'))
  } catch (e) {
    console.error('[pay-notify] decrypt error:', e)
    return null
  }
}
