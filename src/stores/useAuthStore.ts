import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '../api/supabase'
import { cloudApi } from '../api/cloud'
import { profilesApi } from '../api/profiles'
import type { Profile } from '../types/database.types'

export const useAuthStore = defineStore('auth', () => {
  const session = ref<{ access_token: string; refresh_token: string } | null>(null)
  const profile = ref<Profile | null>(null)
  const loading = ref(false)
  const sessionChecked = ref(false)

  const isLoggedIn = computed(() => !!session.value && !!profile.value)
  const userId = computed(() => profile.value?.id ?? '')
  const displayName = computed(() => profile.value?.display_name ?? '用户')

  /**
   * 微信一键登录
   * 云函数(getWXContext → openid → Supabase JWT) → setSession → 拉 profile
   */
  async function loginWithWeChat(displayName?: string): Promise<void> {
    loading.value = true
    try {
      // 1. 调用云函数（云函数内部自动获取 openid 并确保 profile 存在，同时写入昵称）
      const loginResult = await cloudApi.login(displayName)

      // 2. 在本地 Supabase SDK 中设置 session
      const { error: setErr } = await supabase.auth.setSession({
        access_token: loginResult.access_token,
        refresh_token: loginResult.refresh_token,
      })
      if (setErr) throw new Error('设置会话失败: ' + setErr.message)

      session.value = {
        access_token: loginResult.access_token,
        refresh_token: loginResult.refresh_token,
      }
      uni.setStorageSync('wuji_logged_in', '1')

      // 3. 使用云函数返回的 profile（admin 权限已确保存在）
      if ((loginResult as any).profile) {
        profile.value = (loginResult as any).profile
      } else {
        profile.value = await profilesApi.get(loginResult.user.id)
      }
      sessionChecked.value = true
    } finally {
      loading.value = false
    }
  }

  /** 检查本地 session 是否有效，App 启动时调用 */
  async function checkSession(): Promise<boolean> {
    try {
      // 1. 先尝试 Supabase SDK 内部存储（微信环境下通常为空）
      let { data } = await supabase.auth.getSession()

      // 2. SDK 无 session，但 pinia 持久化里有 token → 主动恢复
      if (!data.session && session.value?.access_token && session.value?.refresh_token) {
        console.log('[Auth] 从持久化存储恢复 session...')
        const { data: restored, error } = await supabase.auth.setSession({
          access_token: session.value.access_token,
          refresh_token: session.value.refresh_token,
        })
        if (!error && restored.session) {
          data = restored
          console.log('[Auth] Session 恢复成功')
        } else {
          console.warn('[Auth] Session 恢复失败，需要重新登录', error?.message)
          session.value = null
          profile.value = null
          uni.removeStorageSync('wuji_logged_in')
          sessionChecked.value = true
          return false
        }
      }

      if (!data.session) {
        uni.removeStorageSync('wuji_logged_in')
        sessionChecked.value = true
        return false
      }

      session.value = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      }
      uni.setStorageSync('wuji_logged_in', '1')
      profile.value = await profilesApi.get(data.session.user.id)
      sessionChecked.value = true
      return true
    } catch {
      session.value = null
      profile.value = null
      uni.removeStorageSync('wuji_logged_in')
      sessionChecked.value = true
      return false
    }
  }

  /** 退出登录 */
  async function logout(): Promise<void> {
    await supabase.auth.signOut()
    session.value = null
    profile.value = null
    uni.removeStorageSync('wuji_logged_in')
  }

  /** 更新显示名称 */
  async function updateDisplayName(name: string): Promise<void> {
    if (!userId.value) return
    profile.value = await profilesApi.update(userId.value, { display_name: name })
  }

  return {
    session, profile, loading,
    isLoggedIn, userId, displayName,
    sessionChecked,
    loginWithWeChat, checkSession, logout, updateDisplayName,
  }
}, {
  persist: {
    pick: ['session', 'profile'],
    storage: {
      getItem: (key: string) => uni.getStorageSync(key),
      setItem: (key: string, value: string) => uni.setStorageSync(key, value),
    },
  },
})
