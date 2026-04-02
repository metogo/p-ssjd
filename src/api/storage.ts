/**
 * Supabase Storage 图片上传工具
 * 使用 wx.uploadFile 绕过 fetch 限制，直接调用 Supabase Storage REST API
 *
 * 注意：不能用 Pinia 里持久化的 access_token 直接上传——线上版用户停留久了 token 会过期，
 * 而 SDK 的 insert 会走刷新链，表现成「保存成功但没图」。此处先 refresh/get 再上传。
 * Supabase 网关还要求同时携带 apikey（anon）与 Authorization（用户 JWT）。
 */

declare const wx: any

import { supabase } from './supabase'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const BUCKET = 'asset-images'

async function resolveUploadAccessToken(tokenFallback?: string): Promise<string> {
  const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession()
  if (!refreshErr && refreshed.session?.access_token) {
    try {
      const { useAuthStore } = await import('../stores/useAuthStore')
      useAuthStore().$patch({
        session: {
          access_token: refreshed.session.access_token,
          refresh_token: refreshed.session.refresh_token,
        },
      })
    } catch { /* 避免 api 层强依赖 store 初始化顺序 */ }
    return refreshed.session.access_token
  }
  const { data: { session } } = await supabase.auth.getSession()
  const t = session?.access_token ?? tokenFallback
  if (!t) {
    throw new Error('未登录或会话已过期，请重新打开小程序')
  }
  return t
}

/**
 * 上传资产图片到 Supabase Storage
 * @param filePath 微信临时文件路径
 * @param userId   当前用户 ID（用于路径隔离）
 * @param tokenFallback 可选；仅在 SDK 无 session 时使用（一般应刷新后即有）
 */
export async function uploadAssetImage(
  filePath: string,
  userId: string,
  tokenFallback?: string,
): Promise<string> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('缺少 Supabase 配置')
  }

  const accessToken = await resolveUploadAccessToken(tokenFallback)

  return new Promise((resolve, reject) => {
    const ext = filePath.split('.').pop()?.toLowerCase() || 'jpg'
    const filename = `${userId}/${Date.now()}.${ext}`
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${filename}`

    wx.uploadFile({
      url: uploadUrl,
      filePath,
      name: 'file',
      header: {
        Authorization: `Bearer ${accessToken}`,
        apikey: SUPABASE_ANON_KEY,
        'x-upsert': 'true',
      },
      success(res: any) {
        if (res.statusCode === 200 || res.statusCode === 201) {
          const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${filename}`
          resolve(publicUrl)
        } else {
          console.error('[Storage] 上传失败:', res.statusCode, res.data)
          reject(new Error(`图片上传失败（${res.statusCode}）`))
        }
      },
      fail(err: any) {
        console.error('[Storage] 上传网络错误:', err.errMsg)
        reject(new Error('图片上传网络错误: ' + (err.errMsg || '')))
      },
    })
  })
}
