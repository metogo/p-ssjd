'use strict'
/**
 * 创建微信支付订单云函数
 * 流程: 前端选择方案 → 创建DB订单 → 调用微信支付V3统一下单 → 返回支付参数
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

const PLAN_CONFIG = {
  lifetime: { amount_cents: 2990, desc: '数数家当 终身会员' },
}

function generateNonce() {
  return crypto.randomBytes(16).toString('hex')
}

function buildSignature(method, urlPath, timestamp, nonce, body) {
  const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n${body}\n`
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(message)
  return sign.sign(MCH_PRIVATE_KEY, 'base64')
}

function buildAuthHeader(method, urlPath, body) {
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const nonce = generateNonce()
  const signature = buildSignature(method, urlPath, timestamp, nonce, body)

  return {
    Authorization: `WECHATPAY2-SHA256-RSA2048 mchid="${MCH_ID}",nonce_str="${nonce}",timestamp="${timestamp}",serial_no="${MCH_SERIAL_NO}",signature="${signature}"`,
    timestamp,
    nonce,
  }
}

async function validatePromoCode(code, planType) {
  if (!code) return null

  const { data, error } = await supabaseAdmin
    .from('promo_codes')
    .select('*')
    .eq('code', code.toUpperCase().trim())
    .eq('active', true)
    .single()

  if (error || !data) return { error: '优惠码无效' }

  const applyToNames = { lifetime: '终身会员' }
  if (data.apply_to && data.apply_to !== planType) {
    return { error: `该优惠码仅适用于${applyToNames[data.apply_to] || data.apply_to}` }
  }
  if (data.max_uses && data.used_count >= data.max_uses) {
    return { error: '优惠码已被使用完' }
  }
  const now = Date.now()
  if (data.starts_at && new Date(data.starts_at).getTime() > now) {
    return { error: '优惠码尚未生效' }
  }
  if (data.expires_at && new Date(data.expires_at).getTime() < now) {
    return { error: '优惠码已过期' }
  }

  return { promo: data }
}

function applyDiscount(originalCents, promo) {
  if (!promo) return originalCents
  if (promo.discount_type === 'fixed_price') {
    return Math.max(1, promo.discount_value)
  }
  if (promo.discount_type === 'percentage') {
    return Math.max(1, Math.round(originalCents * promo.discount_value / 100))
  }
  return originalCents
}

exports.main = async (event) => {
  try {
    const { planType, userId, promoCode } = event
    if (!planType || !PLAN_CONFIG[planType]) {
      return { error: '无效的方案类型' }
    }
    if (!userId) {
      return { error: '用户未登录' }
    }
    if (promoCode && (typeof promoCode !== 'string' || promoCode.length > 50)) {
      return { error: '优惠码格式错误' }
    }

    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID || wxContext.FROM_OPENID
    if (!openid) {
      return { error: '微信身份获取失败' }
    }

    // 验证优惠码
    let promoData = null
    if (promoCode) {
      const result = await validatePromoCode(promoCode, planType)
      if (result.error) return { error: result.error }
      promoData = result.promo
    }

    const plan = PLAN_CONFIG[planType]
    const finalAmount = applyDiscount(plan.amount_cents, promoData)
    const outTradeNo = `SSJD_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`

    const descSuffix = promoData ? `(优惠码:${promoData.code})` : ''

    // 1. 在Supabase创建订单记录
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('payment_orders')
      .insert({
        user_id: userId,
        plan_type: planType,
        amount_cents: finalAmount,
        out_trade_no: outTradeNo,
        promo_code_id: promoData ? promoData.id : null,
        status: 'pending',
      })
      .select()
      .single()

    if (orderErr) {
      console.error('[create-order] DB insert error:', orderErr)
      return { error: '创建订单失败' }
    }

    // 2. 调用微信支付V3统一下单
    const appid = wxContext.APPID || 'wxac6cd18117e3c52c'
    const urlPath = '/v3/pay/transactions/jsapi'
    const reqBody = JSON.stringify({
      appid,
      mchid: MCH_ID,
      description: plan.desc + descSuffix,
      out_trade_no: outTradeNo,
      notify_url: 'https://weixin.qq.com/wxpay/pay.php',
      amount: {
        total: finalAmount,
        currency: 'CNY',
      },
      payer: {
        openid,
      },
      attach: order.id,
    })

    const { Authorization, timestamp, nonce } = buildAuthHeader('POST', urlPath, reqBody)

    const wxPayRes = await nodeFetch(`https://api.mch.weixin.qq.com${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': Authorization,
      },
      body: reqBody,
    })

    const wxPayData = await wxPayRes.json()

    if (!wxPayRes.ok || !wxPayData.prepay_id) {
      console.error('[create-order] WeChat Pay error:', JSON.stringify(wxPayData))
      await supabaseAdmin
        .from('payment_orders')
        .update({ status: 'failed' })
        .eq('id', order.id)
      return { error: '支付服务暂不可用，请稍后重试' }
    }

    // 3. 更新订单记录
    await supabaseAdmin
      .from('payment_orders')
      .update({ wx_prepay_id: wxPayData.prepay_id })
      .eq('id', order.id)

    // 4. 构造前端 wx.requestPayment 所需参数并签名
    const payTimestamp = Math.floor(Date.now() / 1000).toString()
    const payNonce = generateNonce()
    const packageStr = `prepay_id=${wxPayData.prepay_id}`

    const paySignMessage = `${appid}\n${payTimestamp}\n${payNonce}\n${packageStr}\n`
    const paySign = crypto.createSign('RSA-SHA256')
    paySign.update(paySignMessage)
    const paySignature = paySign.sign(MCH_PRIVATE_KEY, 'base64')

    return {
      orderId: order.id,
      payParams: {
        timeStamp: payTimestamp,
        nonceStr: payNonce,
        package: packageStr,
        signType: 'RSA',
        paySign: paySignature,
      },
    }
  } catch (err) {
    console.error('[create-order] unexpected error:', err)
    return { error: '订单创建失败，请稍后重试' }
  }
}
