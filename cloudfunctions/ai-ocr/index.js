'use strict'
/**
 * AI 识别云函数
 * mode=asset : 订单截图识别 → 资产字段
 * mode=expiry: 商品包装识别 → 保质期字段（支持多商品）
 */
const fetch = require('node-fetch')
const cloud = require('wx-server-sdk')
const config = require('./config.json')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const DOUBAO_API_KEY = process.env.DOUBAO_API_KEY || config.DOUBAO_API_KEY
const DOUBAO_ENDPOINT = process.env.DOUBAO_ENDPOINT || config.DOUBAO_ENDPOINT || 'ep-20260228150033-p5bnh'
const DOUBAO_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/responses'

const OCR_PROMPT = `提取图中物品信息，直接返回JSON，禁止解释：
{"n":"商品名","nl":"h","p":"99.00","pl":"h","d":"2024-01-01","dl":"h"}
p=价格纯数字(元)；d=日期YYYY-MM-DD(不确定填"")；nl/pl/dl=置信度(h=确认,l=推测)`

const EXPIRY_OCR_PROMPT = `提取图中所有商品的到期信息，直接返回JSON数组，禁止解释：
[{"n":"商品名","m":"2024-01-01","s":"18个月","d":"2025-07-01","sl":180,"nl":"h","dl":"h"}]
字段说明：
n=商品名(无法识别填"未知商品")
m=生产日期YYYY-MM-DD。【重要】包装上常见格式：20240315、2024.03.15、2024/03/15、24年3月、MAR2024等，均需转换为YYYY-MM-DD；封口处的孤立日期（无"生产日期"字样）也视为生产日期
s=保质期原文(如"18个月""365天""2年")；若图中无保质期则填""
d=到期日YYYY-MM-DD，由m+s推算；m或s缺失则填""
sl=保质期天数(整数)；无法计算填0
nl=商品名置信度(h=明确/l=推测)
dl=到期日置信度(h=m和s均识别/l=任一不确定)
一张图有多个商品则返回多个元素`

exports.main = async (event) => {
  const { base64Image, mode } = event

  if (!base64Image) return { error: '未提供图片数据' }
  if (!DOUBAO_API_KEY) return { error: '服务端未配置 AI 密钥' }

  const prompt = mode === 'expiry' ? EXPIRY_OCR_PROMPT : OCR_PROMPT

  try {
    const response = await fetch(DOUBAO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DOUBAO_API_KEY}`,
      },
      body: JSON.stringify({
        model: DOUBAO_ENDPOINT,
        input: [{
          role: 'user',
          content: [
            { type: 'input_image', image_url: `data:image/jpeg;base64,${base64Image}` },
            { type: 'input_text', text: prompt },
          ],
        }],
      }),
    })

    const data = await response.json()

    let content = ''
    const output = data?.output
    if (Array.isArray(output)) {
      for (const item of output) {
        if (item.type === 'message' && Array.isArray(item.content)) {
          for (const c of item.content) {
            if (c.type === 'output_text') content += c.text
          }
        }
      }
    }

    if (!content) return { error: 'AI 返回内容为空' }

    // ── expiry 模式：返回数组 ──
    if (mode === 'expiry') {
      let parsedItems = []
      const arrayMatch = content.match(/\[[\s\S]*\]/)
      if (arrayMatch) {
        try {
          parsedItems = JSON.parse(arrayMatch[0])
          if (!Array.isArray(parsedItems)) parsedItems = [parsedItems]
        } catch {
          const objMatch = content.match(/\{[\s\S]*\}/)
          if (objMatch) {
            try { parsedItems = [JSON.parse(objMatch[0])] } catch { /* ignore */ }
          }
        }
      } else {
        const objMatch = content.match(/\{[\s\S]*\}/)
        if (objMatch) {
          try { parsedItems = [JSON.parse(objMatch[0])] } catch { /* ignore */ }
        }
      }
      if (!parsedItems.length) return { error: '无法解析 AI 返回结果' }
      return {
        items: parsedItems.map(p => ({
          name:            p.n || '未知商品',
          nameLevel:       p.nl === 'h' ? 'high' : 'low',
          manufactureDate: p.m || '',
          shelfLifeText:   p.s || '',
          shelfLifeDays:   Number(p.sl) || 0,
          expiryDate:      p.d || '',
          expiryLevel:     p.dl === 'h' ? 'high' : 'low',
        })),
      }
    }

    // ── asset 模式（默认）：返回单个对象 ──
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return { error: '无法解析 AI 返回结果' }

    const p = JSON.parse(jsonMatch[0])
    return {
      name:         { value: p.n || p.name?.value || '',                    level: (p.nl === 'h' ? 'high' : p.nl === 'l' ? 'low' : p.name?.level || 'low') },
      price:        { value: String(p.p ?? p.price?.value ?? ''),           level: (p.pl === 'h' ? 'high' : p.pl === 'l' ? 'low' : p.price?.level || 'low') },
      purchaseDate: { value: p.d || p.purchaseDate?.value || '',            level: (p.dl === 'h' ? 'high' : p.dl === 'l' ? 'low' : p.purchaseDate?.level || 'low') },
    }
  } catch (err) {
    console.error('[ai-ocr] error:', err)
    return { error: 'AI 识别失败，请重试' }
  }
}
