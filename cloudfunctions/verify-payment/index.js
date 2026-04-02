'use strict'
/**
 * 验证微信支付结果并激活VIP会员
 * 前端 wx.requestPayment 成功后调用，通过 out_trade_no 主动查询微信支付API确认订单状态
 */

const nodeFetch = require('node-fetch')
if (!globalThis.fetch)    globalThis.fetch = nodeFetch
if (!globalThis.Headers)  globalThis.Headers = nodeFetch.Headers
if (!globalThis.Request)  globalThis.Request = nodeFetch.Request
if (!globalThis.Response) globalThis.Response = nodeFetch.Response

const crypto = require('crypto')
const cloud = require('wx-server-sdk')
const { createClient } = require('@supabase/supabase-js')
const config = require('./config.json')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SUPABASE_URL = process.env.SUPABASE_URL || config.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || config.SUPABASE_SERVICE_KEY
const MCH_ID = process.env.MCH_ID || config.MCH_ID
const MCH_SERIAL_NO = process.env.MCH_SERIAL_NO || config.MCH_SERIAL_NO
const MCH_PRIVATE_KEY = (process.env.MCH_PRIVATE_KEY || config.MCH_PRIVATE_KEY || '').replace(/\\n/g, '\n')

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

function generateNonce() {
  return crypto.randomBytes(16).toString('hex')
}

function buildAuthHeader(method, urlPath) {
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const nonce = generateNonce()
  const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n\n`
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(message)
  const signature = sign.sign(MCH_PRIVATE_KEY, 'base64')

  return `WECHATPAY2-SHA256-RSA2048 mchid="${MCH_ID}",nonce_str="${nonce}",timestamp="${timestamp}",serial_no="${MCH_SERIAL_NO}",signature="${signature}"`
}

async function queryWxPayOrder(outTradeNo) {
  const urlPath = `/v3/pay/transactions/out-trade-no/${outTradeNo}?mchid=${MCH_ID}`
  const auth = buildAuthHeader('GET', urlPath)

  const res = await nodeFetch(`https://api.mch.weixin.qq.com${urlPath}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': auth,
    },
  })

  return res.json()
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 用户刚点完支付时，查单接口常短暂返回 NOTPAY/USERPAYING，需短重试避免误判失败
 */
async function queryWxPayOrderWithRetry(outTradeNo) {
  const maxAttempts = 8
  const delayMs = 700
  let last = null
  for (let i = 0; i < maxAttempts; i++) {
    last = await queryWxPayOrder(outTradeNo)
    if (last && last.code) {
      console.warn(`[verify-payment] 微信查单返回 code(${i + 1}/${maxAttempts}):`, last.code, last.message || '')
      if (i < maxAttempts - 1) await sleep(delayMs)
      continue
    }
    if (last && last.trade_state === 'SUCCESS') return last
    if (last && (last.trade_state === 'NOTPAY' || last.trade_state === 'USERPAYING')) {
      console.log(`[verify-payment] 等待支付落账(${i + 1}/${maxAttempts}):`, last.trade_state)
      if (i < maxAttempts - 1) await sleep(delayMs)
      continue
    }
    return last
  }
  return last
}

exports.main = async (event) => {
  try {
    const { orderId } = event
    if (!orderId) return { error: '缺少订单ID' }

    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID || wxContext.FROM_OPENID
    if (!openid) return { error: '微信身份获取失败' }

    // 1. 查询DB订单
    const { data: order, error: dbErr } = await supabaseAdmin
      .from('payment_orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (dbErr || !order) {
      return { error: '订单不存在' }
    }

    if (order.status === 'paid') {
      return { success: true, message: '订单已完成', planType: order.plan_type }
    }

    // 1.5 校验订单归属：当前用户的 openid 必须与订单的 user_id 一致
    const { data: callerProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('wechat_openid', openid)
      .single()

    if (!callerProfile || callerProfile.id !== order.user_id) {
      console.warn('[verify-payment] 订单归属校验失败, openid:', openid, 'order.user_id:', order.user_id)
      return { error: '订单与当前用户不匹配' }
    }

    // 2. 通过 out_trade_no 主动查询微信支付订单状态
    if (!order.out_trade_no) {
      console.error('[verify-payment] 订单缺少 out_trade_no:', orderId)
      return { error: '订单支付信息异常' }
    }

    const wxOrder = await queryWxPayOrderWithRetry(order.out_trade_no)
    console.log('[verify-payment] 微信查询结果:', JSON.stringify(wxOrder))

    if (!wxOrder || wxOrder.trade_state !== 'SUCCESS') {
      const stateMsg =
        (wxOrder && (wxOrder.trade_state_desc || wxOrder.message || wxOrder.trade_state)) || '未知'
      console.log('[verify-payment] 支付未成功:', stateMsg)
      return { error: `支付未完成: ${stateMsg}` }
    }

    // 3. 验证金额一致性（微信/库字段可能为数字或字符串）
    const wxTotal = wxOrder.amount != null && wxOrder.amount.total != null
      ? Number(wxOrder.amount.total)
      : NaN
    const orderAmt = Number(order.amount_cents)
    if (!Number.isNaN(wxTotal) && !Number.isNaN(orderAmt) && wxTotal !== orderAmt) {
      console.error('[verify-payment] 金额不一致! 订单:', orderAmt, '微信:', wxTotal)
      return { error: '支付金额异常，请联系客服' }
    }

    // 4. 原子更新订单状态（仅 pending → paid，防止与 pay-notify 并发重复处理）
    const now = new Date().toISOString()
    const { data: updatedRows } = await supabaseAdmin
      .from('payment_orders')
      .update({
        status: 'paid',
        wx_transaction_id: wxOrder.transaction_id,
        wx_pay_time: now,
        updated_at: now,
      })
      .eq('id', orderId)
      .eq('status', 'pending')
      .select('id')

    if (!updatedRows || updatedRows.length === 0) {
      console.log('[verify-payment] 订单已被其他流程处理:', orderId)
      return { success: true, message: '订单已完成', planType: order.plan_type }
    }

    // 5. 激活VIP会员
    const updates = {
      plan_type: order.plan_type,
      paid_at: now,
      wx_transaction_id: wxOrder.transaction_id,
      expires_at: null,
      updated_at: now,
    }

    const { error: memErr } = await supabaseAdmin
      .from('user_memberships')
      .update(updates)
      .eq('user_id', order.user_id)

    if (memErr) {
      console.error('[verify-payment] 会员激活失败:', memErr)
      return { error: '支付成功但会员激活失败，请联系客服' }
    }

    // 6. 支付成功后原子递增优惠码使用次数（带 max_uses 保护）
    if (order.promo_code_id) {
      try {
        const { data: incremented } = await supabaseAdmin.rpc('increment_promo_used_count', {
          promo_id: order.promo_code_id,
        })
        if (incremented === false) {
          console.warn('[verify-payment] 优惠码已达使用上限:', order.promo_code_id)
        }
      } catch (e) {
        console.warn('[verify-payment] 优惠码计数更新失败(不影响会员):', e.message)
      }
    }

    console.log('[verify-payment] VIP 激活成功:', order.user_id, order.plan_type)

    return {
      success: true,
      planType: order.plan_type,
    }
  } catch (err) {
    console.error('[verify-payment] unexpected error:', err && err.message, err && err.stack)
    return { error: '验证失败，请稍后查看会员状态' }
  }
}
