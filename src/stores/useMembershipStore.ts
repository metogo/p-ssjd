import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, supabaseRestPatch } from '../api/supabase'
import { useAuthStore } from './useAuthStore'
import type { UserMembership } from '../types/database.types'

export type MembershipStatus = 'trial' | 'free' | 'vip'
export type PaywallScene = 'asset_limit' | 'expiry_limit' | 'ai_ocr_limit' | 'family' | 'cover_image'

const FREE_ASSET_LIMIT = 5
const FREE_EXPIRY_LIMIT = 5
const FREE_AI_OCR_LIMIT = 3

export const PLAN_PRICES: Record<string, number> = { lifetime: 2990 }
export const PLAN_NAMES: Record<string, string> = { lifetime: '终身会员' }

export const useMembershipStore = defineStore('membership', () => {
  const membership = ref<UserMembership | null>(null)
  const loading = ref(false)

  const status = computed<MembershipStatus>(() => {
    if (!membership.value) return 'free'
    const now = Date.now()
    const m = membership.value

    if (m.plan_type === 'lifetime') return 'vip'

    if (['weekly', 'monthly', 'yearly'].includes(m.plan_type) && m.expires_at) {
      if (new Date(m.expires_at).getTime() > now) return 'vip'
    }

    if (m.trial_end_at) {
      if (new Date(m.trial_end_at).getTime() > now) return 'trial'
    }

    return 'free'
  })

  const isVipOrTrial = computed(() => status.value === 'vip' || status.value === 'trial')

  const trialDaysLeft = computed(() => {
    if (status.value !== 'trial' || !membership.value?.trial_end_at) return 0
    const diff = new Date(membership.value.trial_end_at).getTime() - Date.now()
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
  })

  const aiOcrUsed = computed(() => membership.value?.ai_ocr_used_count ?? 0)
  const aiOcrLimit = computed(() => isVipOrTrial.value ? Infinity : FREE_AI_OCR_LIMIT)
  const aiOcrRemaining = computed(() => Math.max(0, aiOcrLimit.value - aiOcrUsed.value))

  const vipExpireText = computed(() => {
    if (!membership.value) return ''
    if (membership.value.plan_type === 'lifetime') return '终身会员 · 永不过期'
    if (membership.value.expires_at) {
      const d = membership.value.expires_at.slice(0, 10)
      const nameMap: Record<string, string> = { yearly: '年会员', monthly: '月会员', weekly: '周会员' }
      const name = nameMap[membership.value.plan_type] || '会员'
      return `${name} · ${d} 到期`
    }
    return ''
  })

  function canAddAsset(currentCount: number): boolean {
    if (isVipOrTrial.value) return true
    return currentCount < FREE_ASSET_LIMIT
  }

  function canAddExpiry(currentCount: number): boolean {
    if (isVipOrTrial.value) return true
    return currentCount < FREE_EXPIRY_LIMIT
  }

  function canUseAiOcr(): boolean {
    if (isVipOrTrial.value) return true
    return aiOcrUsed.value < FREE_AI_OCR_LIMIT
  }

  function canAccessFamily(): boolean {
    return isVipOrTrial.value
  }

  function canUploadCover(): boolean {
    return isVipOrTrial.value
  }

  async function fetchMembership(): Promise<void> {
    const authStore = useAuthStore()
    if (!authStore.userId) return
    loading.value = true
    try {
      const { data, error } = await supabase
        .from('user_memberships')
        .select('*')
        .eq('user_id', authStore.userId)
        .single()

      if (error || !data) {
        console.log('[Membership] 未找到会员记录，尝试补建试用记录...')
        const now = new Date().toISOString()
        const trialEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        const { data: created, error: insertErr } = await supabase
          .from('user_memberships')
          .insert({
            user_id: authStore.userId,
            plan_type: 'trial',
            trial_start_at: now,
            trial_end_at: trialEnd,
            ai_ocr_used_count: 0,
            ai_ocr_reset_at: getNextMonthReset(),
          })
          .select()
          .single()
        if (insertErr) {
          console.error('[Membership] 前端补建失败:', insertErr.message)
        } else {
          membership.value = created as UserMembership
          console.log('[Membership] 试用记录已补建')
        }
        return
      }

      membership.value = data as UserMembership

      const now = new Date()
      const resetAt = membership.value.ai_ocr_reset_at
      if (resetAt && new Date(resetAt).getTime() <= now.getTime()) {
        try {
          await supabaseRestPatch('user_memberships', { user_id: authStore.userId }, {
            ai_ocr_used_count: 0,
            ai_ocr_reset_at: getNextMonthReset(),
          })
        } catch {
          console.warn('[Membership] AI OCR 月重置失败，下次登录重试')
        }
        membership.value.ai_ocr_used_count = 0
      }
    } catch (e: any) {
      console.error('[Membership] fetchMembership error:', e?.message)
    } finally {
      loading.value = false
    }
  }

  async function incrementAiOcrCount(): Promise<void> {
    if (!membership.value) return
    const authStore = useAuthStore()
    membership.value.ai_ocr_used_count += 1
    try {
      await supabaseRestPatch('user_memberships', { user_id: authStore.userId }, {
        ai_ocr_used_count: membership.value.ai_ocr_used_count,
      })
    } catch {
      console.warn('[membership] OCR 次数更新失败，不影响使用')
    }
  }

  function getPaywallInfo(scene: PaywallScene) {
    const map = {
      asset_limit: {
        title: '解锁无限录入',
        desc: `免费版可录入 ${FREE_ASSET_LIMIT} 件资产，开通 VIP 后不再受限`,
      },
      expiry_limit: {
        title: '解锁无限到期追踪',
        desc: `免费版可追踪 ${FREE_EXPIRY_LIMIT} 件到期物品，开通 VIP 后不再受限`,
      },
      ai_ocr_limit: {
        title: '解锁无限 AI 识别',
        desc: `本月 AI 识别次数已用完（${FREE_AI_OCR_LIMIT} 次/月），开通后畅享无限次`,
      },
      family: {
        title: '开启家庭共享',
        desc: '邀请家人一起管理物品，资产和到期信息实时同步',
      },
      cover_image: {
        title: '为物品添加封面',
        desc: '给每件物品一张照片，管理更直观',
      },
    }
    return map[scene]
  }

  return {
    membership, loading,
    status, isVipOrTrial, trialDaysLeft,
    aiOcrUsed, aiOcrLimit, aiOcrRemaining,
    vipExpireText,
    canAddAsset, canAddExpiry, canUseAiOcr, canAccessFamily, canUploadCover,
    fetchMembership, incrementAiOcrCount,
    getPaywallInfo,
    FREE_ASSET_LIMIT, FREE_EXPIRY_LIMIT, FREE_AI_OCR_LIMIT,
  }
})

function getNextMonthReset(): string {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return next.toISOString()
}
