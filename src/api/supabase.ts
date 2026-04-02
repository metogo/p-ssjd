/// <reference types="vite/client" />

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { PostgrestError } from '@supabase/supabase-js'

declare const wx: any

/**
 * 基于 wx.request 的 fetch 实现，供 Supabase SDK 使用
 * Supabase SDK 内部依赖 Fetch API（fetch / Response / Headers），
 * 微信小程序没有这些 Web API，通过 createClient 的 global.fetch 选项注入
 */
function wxFetch(input: string | { href?: string; toString(): string }, init?: any): Promise<any> {
  const url = typeof input === 'object' && input !== null
    ? (input.href || input.toString())
    : String(input)
  const options = init || {}
  const method = (options.method || 'GET').toUpperCase()

  const headers: Record<string, string> = {}
  if (options.headers) {
    if (typeof options.headers.forEach === 'function') {
      options.headers.forEach((v: string, k: string) => { headers[k] = v })
    } else if (typeof options.headers === 'object') {
      Object.keys(options.headers).forEach(k => { headers[k] = options.headers[k] })
    }
  }

  const body = options.body

  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method,
      header: headers,
      data: body,
      dataType: 'text',
      responseType: 'text',
      success(res: any) {
        const respHeaders: Record<string, string> = {}
        if (res.header) {
          Object.keys(res.header).forEach(k => {
            respHeaders[k.toLowerCase()] = res.header[k]
          })
        }
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          statusText: '',
          url,
          headers: {
            get(name: string) { return respHeaders[name.toLowerCase()] ?? null },
            set(name: string, value: string) { respHeaders[name.toLowerCase()] = value },
            has(name: string) { return name.toLowerCase() in respHeaders },
            append(name: string, value: string) {
              const k = name.toLowerCase()
              respHeaders[k] = respHeaders[k] ? respHeaders[k] + ', ' + value : value
            },
            forEach(cb: (value: string, key: string) => void) {
              Object.keys(respHeaders).forEach(k => cb(respHeaders[k], k))
            },
          },
          json() {
            try {
              return Promise.resolve(typeof res.data === 'string' ? JSON.parse(res.data) : res.data)
            } catch (e) { return Promise.reject(e) }
          },
          text() {
            return Promise.resolve(typeof res.data === 'string' ? res.data : JSON.stringify(res.data))
          },
          clone() { return this },
        })
      },
      fail(err: any) {
        reject(new TypeError('Network request failed: ' + (err.errMsg || '')))
      },
    })
  })
}

const supabaseUrl    = import.meta.env.VITE_SUPABASE_URL    as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

console.log('[Supabase] URL =', supabaseUrl, '| Key 长度 =', supabaseAnonKey?.length)

let _client: SupabaseClient | null = null
let _missingAlerted = false

function isConfigured(): boolean {
  return !!(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('placeholder') &&
    !supabaseAnonKey.includes('placeholder')
  )
}

function showConfigMissingTip(): void {
  if (_missingAlerted) return
  _missingAlerted = true
  console.error('[Supabase] 环境变量未配置，请在 .env.development 中填入真实的 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY')
  setTimeout(() => {
    uni.showModal({
      title: '需要配置 Supabase',
      content: '请在项目根目录的 .env.development 文件中填入你的 Supabase 项目 URL 和 anon key，然后重新运行 pnpm run dev:mp-weixin',
      showCancel: false,
      confirmText: '知道了',
    })
  }, 500)
}

function getClient(): SupabaseClient {
  if (_client) return _client

  const clientOptions = {
    global: { fetch: wxFetch as any },
  }

  if (!isConfigured()) {
    showConfigMissingTip()
    const DUMMY_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlhdCI6MTcwMDAwMDAwMH0.placeholder_sig_not_real'
    _client = createClient('https://demo.supabase.co', DUMMY_JWT, clientOptions)
    return _client
  }

  _client = createClient(supabaseUrl!, supabaseAnonKey!, clientOptions)
  return _client
}

/** Supabase 客户端（通过 Proxy 实现懒初始化，调用时才创建） */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getClient() as any)[prop]
  },
})

const ERROR_MAP: Record<string, string> = {
  '23505': '数据已存在',
  'PGRST301': '无访问权限',
  'PGRST116': '数据不存在',
  'PGRST204': '操作成功，无返回数据',
  '42501': '权限不足',
}

function handleSupabaseError(error: PostgrestError): void {
  const userMessage = ERROR_MAP[error.code] ?? '操作失败，请重试'

  if (import.meta.env.DEV) {
    console.error('[Supabase Error]', error.code, error.message, error.details)
  }

  import('../stores/useUIStore').then(({ useUIStore }) => {
    useUIStore().showError(userMessage)
  }).catch(() => {
    uni.showToast({ title: userMessage, icon: 'none', duration: 2000 })
  })
}

/**
 * 统一数据库查询包装器（用于 GET / POST）
 */
export async function dbQuery<T>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fn: () => any
): Promise<T> {
  const { data, error } = await fn()

  if (error) {
    handleSupabaseError(error)
    throw error
  }

  return data!
}

// ═══════════════════════════════════════════════════════════════════
// 直接 REST 调用（绕过 Supabase SDK 的 URL 构建）
// ═══════════════════════════════════════════════════════════════════
// 微信小程序的 URL polyfill 存在 bug：
//   url.searchParams.append('id', 'eq.UUID')  →  searchParams 对象正确更新
//   url.toString()  →  返回不含 query 的原始 URL（searchParams 不同步）
// Supabase SDK 在发起请求前调用 this.url.toString()，导致 PATCH/DELETE 的
// WHERE 条件（?id=eq.UUID）丢失，触发 "UPDATE requires a WHERE clause" 错误。
// 解决方案：对需要 WHERE 条件的 PATCH/DELETE 操作，手动构造 URL 字符串直接调用
// wx.request，完全绕过 SDK 的 URL 对象序列化链路。
// ═══════════════════════════════════════════════════════════════════

async function getAuthHeaders(): Promise<Record<string, string>> {
  const client = getClient()
  const { data } = await client.auth.getSession()
  const token = data?.session?.access_token ?? ''
  return {
    'apikey': supabaseAnonKey || '',
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * 直接 REST PATCH：手动构造带 WHERE 的 URL，绕过 URL polyfill bug
 *
 * @param table   表名
 * @param filters PostgREST 过滤条件，如 { id: uuid }  →  ?id=eq.{uuid}
 * @param body    更新数据
 * @returns       更新后的单行记录
 */
export async function supabaseRestPatch<T>(
  table: string,
  filters: Record<string, string>,
  body: Record<string, unknown>,
): Promise<T> {
  const filterStr = Object.entries(filters)
    .map(([col, val]) => `${col}=eq.${encodeURIComponent(val)}`)
    .join('&')
  const url = `${supabaseUrl}/rest/v1/${table}?${filterStr}&select=*`
  const headers = await getAuthHeaders()

  const res = await wxFetch(url, {
    method: 'PATCH',
    headers: { ...headers, 'Accept': 'application/vnd.pgrst.object+json', 'Prefer': 'return=representation' },
    body: JSON.stringify(body),
  })

  const parsed = await res.json()

  if (!res.ok) {
    const pgError = parsed as PostgrestError
    handleSupabaseError(pgError)
    throw pgError
  }

  // 部分环境下 Accept: vnd.pgrst.object+json 仍可能收到单元素数组，统一成单行
  const result = Array.isArray(parsed) && parsed.length === 1 ? parsed[0] : parsed
  return result as T
}

/**
 * 直接 REST GET：手动构造带 WHERE 的 URL，绕过 URL polyfill bug
 */
export async function supabaseRestGet<T>(
  table: string,
  filters: Record<string, string>,
  select = '*',
): Promise<T[]> {
  const filterStr = Object.entries(filters)
    .map(([col, val]) => `${col}=eq.${encodeURIComponent(val)}`)
    .join('&')
  const url = `${supabaseUrl}/rest/v1/${table}?${filterStr}&select=${select}`
  const headers = await getAuthHeaders()

  const res = await wxFetch(url, {
    method: 'GET',
    headers,
  })

  const result = await res.json()

  if (!res.ok) {
    const pgError = result as PostgrestError
    handleSupabaseError(pgError)
    throw pgError
  }

  return result as T[]
}

export async function supabaseRestPatchMany(
  table: string,
  filters: Record<string, string>,
  body: Record<string, unknown>,
): Promise<void> {
  const filterStr = Object.entries(filters)
    .map(([col, val]) => `${col}=eq.${encodeURIComponent(val)}`)
    .join('&')
  const url = `${supabaseUrl}/rest/v1/${table}?${filterStr}`
  const headers = await getAuthHeaders()

  const res = await wxFetch(url, {
    method: 'PATCH',
    headers: { ...headers, 'Prefer': 'return=minimal' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const result = await res.json()
    const pgError = result as PostgrestError
    handleSupabaseError(pgError)
    throw pgError
  }
}

export async function supabaseRestPatchByIds(
  table: string,
  ids: string[],
  body: Record<string, unknown>,
): Promise<void> {
  if (!ids.length) return
  const inList = ids.join(',')
  const url = `${supabaseUrl}/rest/v1/${table}?id=in.(${inList})`
  const headers = await getAuthHeaders()

  const res = await wxFetch(url, {
    method: 'PATCH',
    headers: { ...headers, 'Prefer': 'return=minimal' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const result = await res.json()
    const pgError = result as PostgrestError
    handleSupabaseError(pgError)
    throw pgError
  }
}
