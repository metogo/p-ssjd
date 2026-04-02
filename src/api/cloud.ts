/**
 * 云函数 & AI OCR 调用封装
 */
import type { LoginResult, OcrResult } from '../types/api'

declare const wx: any

const DOUBAO_API_KEY = import.meta.env.VITE_DOUBAO_API_KEY as string || ''
const DOUBAO_ENDPOINT = import.meta.env.VITE_DOUBAO_ENDPOINT as string || ''
const DOUBAO_LITE_ENDPOINT = import.meta.env.VITE_DOUBAO_LITE_ENDPOINT as string || ''
const DOUBAO_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/responses'

const OCR_PROMPT = `提取图中所有物品信息，直接返回JSON数组，禁止任何解释：
[{"n":"商品名","nl":"h","p":"99.00","pl":"h","d":"2024-01-01","dl":"h","c":"数码"}]
字段：n=名称(保留品牌型号,去平台前缀),p=价格纯数字(元,取实付),d=日期YYYY-MM-DD(不确定填""),c=品类(数码/家电/服饰/家具/运动/其他)
nl/pl/dl=置信度(h=确认,l=推测)；多物品返回多元素`

const NL_PARSE_PROMPT = `从用户描述中提取物品信息，直接返回JSON，禁止解释：
{"n":"物品名","nl":"h","p":"3000","pl":"h","d":"2024-01-01","dl":"h","c":"数码"}
n=名称；p=价格纯数字(元,没提到填"")；d=日期YYYY-MM-DD(如"去年3月"请推算)；c=品类(数码/家电/服饰/家具/运动/其他)
nl/pl/dl=置信度(h=明确,l=推测)`

const NL_EXPIRY_PROMPT = `从用户描述中提取到期/保质期信息，直接返回JSON，禁止解释：
{"n":"物品名","pd":"2024-01-01","exp":"18个月","d":"2025-07-01","t":"食品","r":"30"}
n=物品名称；pd=生产日期/起算日YYYY-MM-DD(如"去年3月"请推算,没提到填"")；exp=有效期/保质期原文(如12个月/365天/2年,没提到填"")；d=到期日期YYYY-MM-DD(pd+exp推算,或用户直接说的到期日)；t=类别(食品/证件/药品/化妆品/保险/耗材等)；r=建议提前提醒天数(默认30)`

// 包装背面识别：提取生产日期+保质期→推算到期日
const EXPIRY_OCR_PROMPT = `# 角色：商品保质期提取器
# 任务：从实拍图中提取，直接输出JSON数组。
[{"n":"商品名","pd":"2024-01-01","exp":"18个月","d":"2025-07-01"}]
# 规则：
1. pd=生产日期YYYY-MM-DD，寻找喷码/钢印/印刷位置，格式如20240315需转换
2. exp=保质期原文(如12个月/365天/2年)，原样保留
3. d=到期日YYYY-MM-DD，pd+exp推算
4. 无法识别填null。多商品返回多元素`

// 将保质期原文（如"9个月"/"365天"/"2年"/"18月"）转换为天数，无法解析返回 0
function parseShelfLifeDays(text: string): number {
  if (!text) return 0
  const t = text.trim()
  const yearMatch = t.match(/(\d+(?:\.\d+)?)\s*年/)
  if (yearMatch) return Math.round(parseFloat(yearMatch[1]) * 365)
  const monthMatch = t.match(/(\d+(?:\.\d+)?)\s*个?月/)
  if (monthMatch) return Math.round(parseFloat(monthMatch[1]) * 30)
  const weekMatch = t.match(/(\d+(?:\.\d+)?)\s*[周週]/)
  if (weekMatch) return Math.round(parseFloat(weekMatch[1]) * 7)
  const dayMatch = t.match(/(\d+)\s*[天日]/)
  if (dayMatch) return parseInt(dayMatch[1])
  return 0
}

function addDaysToDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)
  const ry = date.getFullYear()
  const rm = String(date.getMonth() + 1).padStart(2, '0')
  const rd = String(date.getDate()).padStart(2, '0')
  return `${ry}-${rm}-${rd}`
}

async function callAiText(prompt: string): Promise<string> {
  if (!DOUBAO_API_KEY) throw new Error('AI 识别未配置，请联系管理员')
  const model = DOUBAO_LITE_ENDPOINT || DOUBAO_ENDPOINT
  if (!model) throw new Error('AI 识别未配置，请联系管理员')

  const useLite = !!DOUBAO_LITE_ENDPOINT
  const url = useLite
    ? 'https://ark.cn-beijing.volces.com/api/v3/chat/completions'
    : DOUBAO_API_URL
  const body = useLite
    ? { model, messages: [{ role: 'user', content: prompt }] }
    : { model, input: [{ role: 'user', content: [{ type: 'input_text', text: prompt }] }] }

  const data = await wxRequest(url, body, {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${DOUBAO_API_KEY}`,
  })

  if (useLite) return data?.choices?.[0]?.message?.content || ''
  return extractVisionText(data)
}

function extractVisionText(data: any): string {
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
  return content
}

function parseJsonArray(content: string): any[] {
  const arrayMatch = content.match(/\[[\s\S]*\]/)
  if (arrayMatch) {
    try {
      const parsed = JSON.parse(arrayMatch[0])
      return Array.isArray(parsed) ? parsed : [parsed]
    } catch { /* fall through */ }
  }
  const objMatch = content.match(/\{[\s\S]*\}/)
  if (!objMatch) throw new Error('无法解析 AI 返回结果')
  try {
    return [JSON.parse(objMatch[0])]
  } catch {
    throw new Error('AI 返回格式异常，请重试')
  }
}

function compressImage(filePath: string, compressedWidth = 600, quality = 20): Promise<string> {
  return new Promise((resolve) => {
    wx.compressImage({
      src: filePath,
      quality,
      compressedWidth,
      success(res: any) { resolve(res.tempFilePath) },
      fail() {
        // 压缩失败时（常见于 HEIC）：用 canvas 将图片重绘为 JPEG 后再传出
        // 如果 canvas 也不可用则降级使用原路径（AI 接口会报错，用户会看到识别失败提示）
        convertToJpeg(filePath, compressedWidth).then(resolve).catch(() => resolve(filePath))
      },
    })
  })
}

// 通过 canvas 将任意格式（包括 HEIC）转换为 JPEG
function convertToJpeg(filePath: string, maxWidth = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.createOffscreenCanvas
      ? resolveViaOffscreenCanvas(filePath, maxWidth, resolve, reject)
      : reject(new Error('不支持离屏 canvas'))
  })
}

function resolveViaOffscreenCanvas(
  filePath: string,
  maxWidth: number,
  resolve: (v: string) => void,
  reject: (e: any) => void,
) {
  wx.getImageInfo({
    src: filePath,
    success(info: any) {
      const scale = Math.min(1, maxWidth / info.width)
      const w = Math.round(info.width * scale)
      const h = Math.round(info.height * scale)
      try {
        const canvas = wx.createOffscreenCanvas({ type: '2d', width: w, height: h })
        const ctx = canvas.getContext('2d')
        const img = canvas.createImage()
        img.onload = () => {
          ctx.drawImage(img, 0, 0, w, h)
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality: 0.75,
            success: (res: any) => resolve(res.tempFilePath),
            fail: reject,
          })
        }
        img.onerror = reject
        img.src = filePath
      } catch (e) {
        reject(e)
      }
    },
    fail: reject,
  })
}

function readFileAsBase64(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success(res: any) { resolve(res.data) },
      fail(err: any) { reject(new Error('读取图片失败: ' + (err.errMsg || ''))) },
    })
  })
}

function wxRequest(url: string, data: any, headers: Record<string, string>): Promise<any> {
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method: 'POST',
      header: headers,
      data,
      timeout: 60000,
      success(res: any) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          const errMsg = res.data?.error?.message || res.data?.message || `HTTP ${res.statusCode}`
          reject(new Error('AI 服务异常: ' + errMsg))
        }
      },
      fail(err: any) {
        console.error('[wxRequest] fail:', JSON.stringify(err))
        reject(new Error('网络请求失败，请检查网络后重试'))
      },
    })
  })
}

export const cloudApi = {
  async login(displayName?: string): Promise<LoginResult> {
    const maxRetries = 2
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`[CloudApi] 调用云函数 login... (第${attempt}次)`)
      try {
        const res = await wx.cloud.callFunction({
          name: 'login',
          data: { displayName },
        }) as any
        console.log('[CloudApi] 云函数原始返回:', JSON.stringify(res.result))
        if (res.result?.error) throw new Error(res.result.error)
        return res.result as LoginResult
      } catch (e: any) {
        const msg = e.message || e.errMsg || ''
        const isTimeout = msg.includes('TIME_LIMIT') || msg.includes('timed out') || (e.errCode === -504003)
        if (isTimeout && attempt < maxRetries) {
          console.warn(`[CloudApi] 云函数超时，${attempt}s 后重试...`)
          await new Promise(r => setTimeout(r, attempt * 1000))
          continue
        }
        console.error('[CloudApi] 云函数调用异常:', msg, JSON.stringify(e))
        throw e
      }
    }
    throw new Error('登录失败，请稍后重试')
  },

  async aiOcr(filePath: string, onStage?: (stage: string) => void): Promise<Array<OcrResult & { category?: string }>> {
    if (!DOUBAO_API_KEY || !DOUBAO_ENDPOINT) {
      throw new Error('AI 识别未配置，请联系管理员')
    }

    onStage?.('compress')
    const compressed = await compressImage(filePath)

    onStage?.('upload')
    const base64Data = await readFileAsBase64(compressed)
    console.log('[AI-OCR] 压缩后 base64 长度:', base64Data.length, '(约', Math.round(base64Data.length / 1024), 'KB)')

    onStage?.('analyze')
    const data = await wxRequest(DOUBAO_API_URL, {
      model: DOUBAO_ENDPOINT,
      input: [{
        role: 'user',
        content: [
          { type: 'input_image', image_url: `data:image/jpeg;base64,${base64Data}` },
          { type: 'input_text', text: OCR_PROMPT },
        ],
      }],
    }, {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DOUBAO_API_KEY}`,
    })

    const content = extractVisionText(data)
    if (!content) throw new Error('AI 返回内容为空')

    onStage?.('parse')

    const parsedItems = parseJsonArray(content)
    console.log('[AI-OCR] 识别到', parsedItems.length, '个物品')

    return parsedItems.map((p: any) => ({
      name:         { value: p.n || p.name?.value || '',                    level: (p.nl === 'h' ? 'high' : p.nl === 'l' ? 'low' : p.name?.level || 'low') },
      price:        { value: String(p.p ?? p.price?.value ?? ''),           level: (p.pl === 'h' ? 'high' : p.pl === 'l' ? 'low' : p.price?.level || 'low') },
      purchaseDate: { value: p.d || p.purchaseDate?.value || '',            level: (p.dl === 'h' ? 'high' : p.dl === 'l' ? 'low' : p.purchaseDate?.level || 'low') },
      category: p.c || p.category || '',
      rawText: '',
    }))
  },

  // 包装背面拍照识别：提取商品名、生产日期、保质期 → 推算到期日
  async aiOcrExpiry(filePath: string): Promise<Array<{
    name: string
    nameLevel: 'high' | 'low'
    manufactureDate: string
    shelfLifeText: string
    shelfLifeDays: number
    expiryDate: string
    expiryLevel: 'high' | 'low'
  }>> {
    if (!DOUBAO_API_KEY || !DOUBAO_ENDPOINT) {
      throw new Error('AI 识别未配置，请联系管理员')
    }

    // 包装文字需要清晰度：800px + quality 50%，约 50-80KB，确保喷码/钢印可读
    const compressed = await compressImage(filePath, 800, 50)
    const base64Data = await readFileAsBase64(compressed)
    console.log('[expiry-ocr] base64 长度:', base64Data.length, '(约', Math.round(base64Data.length / 1024), 'KB)')

    const data = await wxRequest(DOUBAO_API_URL, {
      model: DOUBAO_ENDPOINT,
      input: [{
        role: 'user',
        content: [
          { type: 'input_image', image_url: `data:image/jpeg;base64,${base64Data}` },
          { type: 'input_text', text: EXPIRY_OCR_PROMPT },
        ],
      }],
    }, {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DOUBAO_API_KEY}`,
    })

    const content = extractVisionText(data)
    if (!content) throw new Error('AI 返回内容为空')

    const parsedItems = parseJsonArray(content)

    return parsedItems.map((p: any) => {
      const name = p.n || '未知商品'
      const manufactureDate = p.pd || p.m || ''
      const shelfLifeText = p.exp || p.s || ''
      const expiryDate = p.d || ''
      const shelfLifeDays = parseShelfLifeDays(shelfLifeText)
      // 置信度：有到期日且有生产日期则 high
      const expiryLevel = (expiryDate && manufactureDate) ? 'high' : 'low'
      return { name, nameLevel: name !== '未知商品' ? 'high' as const : 'low' as const, manufactureDate, shelfLifeText, shelfLifeDays, expiryDate, expiryLevel: expiryLevel as 'high' | 'low' }
    })
  },

  async aiTextParse(text: string): Promise<OcrResult & { category?: string }> {
    const today = new Date().toISOString().slice(0, 10)
    const prompt = NL_PARSE_PROMPT + `\n\n当前日期：${today}\n用户输入：${text}`

    const content = await callAiText(prompt)
    if (!content) throw new Error('AI 返回内容为空')

    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('无法解析 AI 返回结果')

    let parsed: any
    try {
      parsed = JSON.parse(jsonMatch[0])
    } catch {
      throw new Error('AI 返回格式异常，请重试')
    }

    return {
      name:         { value: parsed.n || parsed.name?.value || '',                    level: (parsed.nl === 'h' ? 'high' : parsed.nl === 'l' ? 'low' : parsed.name?.level || 'low') },
      price:        { value: String(parsed.p ?? parsed.price?.value ?? ''),           level: (parsed.pl === 'h' ? 'high' : parsed.pl === 'l' ? 'low' : parsed.price?.level || 'low') },
      purchaseDate: { value: parsed.d || parsed.purchaseDate?.value || '',            level: (parsed.dl === 'h' ? 'high' : parsed.dl === 'l' ? 'low' : parsed.purchaseDate?.level || 'low') },
      category: parsed.c || parsed.category || '',
      rawText: text,
    }
  },

  async inferExpiryType(itemName: string): Promise<string> {
    if (!itemName.trim()) return ''
    try {
      const prompt = `根据物品名称判断它属于什么类别。只返回类别名词（2-4个字），不要包含"期限""到期""有效期"等时间词，不要解释。
举例：洗面奶→化妆品，驾驶证→证件，攀岩绳→安全装备，牛奶→食品，布洛芬→药品，滤芯→耗材，灭火器→消防，车险→保险，域名→订阅，轮胎→汽车配件。

物品名称：${itemName.trim()}`

      const content = await callAiText(prompt)
      console.log('[inferExpiryType] 原始返回:', JSON.stringify(content), '| 解析后:', content.trim().replace(/["""。.、\s]/g, '').slice(0, 10))
      return content.trim().replace(/["""。.、\s]/g, '').slice(0, 10)
    } catch (err: any) {
      console.warn('[inferExpiryType] 推断失败:', err?.message || err)
      return ''
    }
  },

  async inferCategory(itemName: string): Promise<{ category: string; lifespanDays: number }> {
    if (!itemName.trim()) return { category: '', lifespanDays: 730 }
    try {
      const prompt = `根据物品名称判断品类，并估算该物品的合理使用寿命（天数）。
严格以JSON返回，不要解释：{"category":"品类名","days":天数}

品类要求：简短的名词（2-4个字），如：数码产品、家电、服饰、家具、运动装备、厨具、办公用品、出行工具、个护美妆、母婴用品、食品饮料、宠物用品等。
天数要求：普通消费品按正常使用寿命估算，如手机1095天(3年)、冰箱3650天(10年)、衣服365天(1年)。

物品名称：${itemName.trim()}`

      const content = await callAiText(prompt)
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        const cat = String(parsed.category || '').replace(/["""。.、\s]/g, '').slice(0, 10)
        const days = parseInt(parsed.days) || 730
        return { category: cat, lifespanDays: Math.max(1, days) }
      }
      return { category: '', lifespanDays: 730 }
    } catch {
      return { category: '', lifespanDays: 730 }
    }
  },

  async aiTextParseExpiry(text: string): Promise<{
    name: string
    expiryDate: string
    expiryType: string
    remindDays: number
    manufactureDate: string
    shelfLifeText: string
  }> {
    const today = new Date().toISOString().slice(0, 10)
    const prompt = NL_EXPIRY_PROMPT + `\n\n当前日期：${today}\n用户输入：${text}`

    const content = await callAiText(prompt)
    if (!content) throw new Error('AI 返回内容为空')

    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('无法解析 AI 返回结果')

    let parsed: any
    try {
      parsed = JSON.parse(jsonMatch[0])
    } catch {
      throw new Error('AI 返回格式异常，请重试')
    }

    const name = parsed.n || ''
    const manufactureDate = parsed.pd || ''
    const shelfLifeText = parsed.exp || ''
    let expiryDate = parsed.d || ''

    if (!expiryDate && manufactureDate && shelfLifeText) {
      const days = parseShelfLifeDays(shelfLifeText)
      if (days > 0) {
        expiryDate = addDaysToDate(manufactureDate, days)
      }
    }

    return {
      name,
      expiryDate,
      expiryType: parsed.t || '',
      remindDays: parseInt(parsed.r) || 30,
      manufactureDate,
      shelfLifeText,
    }
  },

  async createOrder(planType: 'weekly' | 'yearly' | 'lifetime', userId: string, promoCode?: string): Promise<{
    orderId?: string
    payParams?: {
      timeStamp: string
      nonceStr: string
      package: string
      signType: string
      paySign: string
    }
    error?: string
  }> {
    try {
      const res: any = await new Promise((resolve, reject) => {
        wx.cloud.callFunction({
          name: 'create-order',
          data: { planType, userId, promoCode: promoCode || undefined },
          timeout: 30000,
          success: (r: any) => resolve(r.result),
          fail: (e: any) => reject(e),
        })
      })
      if (res.error) return { error: res.error }
      return { orderId: res.orderId, payParams: res.payParams }
    } catch (err: any) {
      console.error('[cloudApi.createOrder] error:', err)
      return { error: '网络异常，请重试' }
    }
  },

  async verifyPayment(orderId: string): Promise<{
    success?: boolean
    planType?: string
    error?: string
  }> {
    try {
      const res: any = await new Promise((resolve, reject) => {
        wx.cloud.callFunction({
          name: 'verify-payment',
          data: { orderId },
          // 默认 3s 极易超时：查微信订单 + 写库 + 冷启动经常 >3s，表现为「验证失败」但支付实际成功
          timeout: 60000,
          success: (r: any) => resolve(r.result),
          fail: (e: any) => reject(e),
        })
      })
      if (res.error) return { error: res.error }
      return { success: res.success, planType: res.planType }
    } catch (err: any) {
      console.error('[cloudApi.verifyPayment] error:', err)
      return { error: '验证失败，请稍后查看会员状态' }
    }
  },
}
