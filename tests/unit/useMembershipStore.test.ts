import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useMembershipStore } from '../../src/stores/useMembershipStore'
import { useAuthStore } from '../../src/stores/useAuthStore'
import type { UserMembership } from '../../src/types/database.types'

vi.mock('../../src/api/supabase', () => ({
  supabase: {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
      insert: vi.fn().mockReturnThis(),
    }),
    auth: { getSession: vi.fn(), setSession: vi.fn(), signOut: vi.fn() },
  },
  supabaseRestPatch: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../src/api/cloud', () => ({ cloudApi: {} }))
vi.mock('../../src/api/profiles', () => ({ profilesApi: { get: vi.fn(), update: vi.fn() } }))

// ── 辅助函数 ──────────────────────────────────────────────
function makeMembership(overrides: Partial<UserMembership> = {}): UserMembership {
  return {
    id: 'm-1',
    user_id: 'user-1',
    plan_type: 'free',
    expires_at: null,
    trial_start_at: null,
    trial_end_at: null,
    ai_ocr_used_count: 0,
    ai_ocr_reset_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  } as UserMembership
}

function future(days: number) {
  return new Date(Date.now() + days * 86400000).toISOString()
}

function past(days: number) {
  return new Date(Date.now() - days * 86400000).toISOString()
}

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — status computed', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('无会员记录 → free', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.status).toBe('free')
  })

  it('lifetime 会员 → vip', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'lifetime' })
    expect(store.status).toBe('vip')
  })

  it('在有效期内的年会员 → vip', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'yearly', expires_at: future(30) })
    expect(store.status).toBe('vip')
  })

  it('已过期的年会员 → free', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'yearly', expires_at: past(1) })
    expect(store.status).toBe('free')
  })

  it('在试用期内 → trial', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({
      plan_type: 'trial',
      trial_start_at: past(5),
      trial_end_at: future(25),
    })
    expect(store.status).toBe('trial')
  })

  it('试用期已过 → free', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({
      plan_type: 'trial',
      trial_start_at: past(31),
      trial_end_at: past(1),
    })
    expect(store.status).toBe('free')
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — canAddAsset', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('免费用户，未达上限（4件）→ 可以添加', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.canAddAsset(4)).toBe(true)
  })

  it('免费用户，已达上限（5件）→ 不可添加', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.canAddAsset(5)).toBe(false)
  })

  it('VIP 用户，超过免费上限也可以添加', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'lifetime' })
    expect(store.canAddAsset(100)).toBe(true)
  })

  it('试用期用户，超过免费上限也可以添加', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'trial', trial_end_at: future(10) })
    expect(store.canAddAsset(50)).toBe(true)
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — canAddExpiry', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('免费用户 4件 → 可以', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.canAddExpiry(4)).toBe(true)
  })

  it('免费用户 5件 → 不可以', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.canAddExpiry(5)).toBe(false)
  })

  it('VIP → 无限制', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'lifetime' })
    expect(store.canAddExpiry(999)).toBe(true)
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — canUseAiOcr', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('免费用户，已用0次 → 可以', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ ai_ocr_used_count: 0 })
    expect(store.canUseAiOcr()).toBe(true)
  })

  it('免费用户，已用2次 → 可以', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ ai_ocr_used_count: 2 })
    expect(store.canUseAiOcr()).toBe(true)
  })

  it('免费用户，已用3次（达上限）→ 不可以', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ ai_ocr_used_count: 3 })
    expect(store.canUseAiOcr()).toBe(false)
  })

  it('VIP 用户，已用100次 → 仍可以', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'lifetime', ai_ocr_used_count: 100 })
    expect(store.canUseAiOcr()).toBe(true)
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — aiOcrRemaining', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('免费用户，用了1次，剩余2次', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ ai_ocr_used_count: 1 })
    expect(store.aiOcrRemaining).toBe(2)
  })

  it('免费用户，用完3次，剩余0次', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ ai_ocr_used_count: 3 })
    expect(store.aiOcrRemaining).toBe(0)
  })

  it('无会员记录，剩余3次（默认免费上限）', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.aiOcrRemaining).toBe(3)
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — vipExpireText', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lifetime 显示"终身会员 · 永不过期"', () => {
    const store = useMembershipStore()
    store.membership = makeMembership({ plan_type: 'lifetime' })
    expect(store.vipExpireText).toBe('终身会员 · 永不过期')
  })

  it('无会员记录返回空字符串', () => {
    const store = useMembershipStore()
    store.membership = null
    expect(store.vipExpireText).toBe('')
  })
})

// ──────────────────────────────────────────────────────────
describe('useMembershipStore — getPaywallInfo', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('返回正确的场景文案', () => {
    const store = useMembershipStore()
    const info = store.getPaywallInfo('ai_ocr_limit')
    expect(info.title).toContain('AI 识别')
    expect(info.desc).toContain('3 次')
  })

  it('asset_limit 场景包含资产限制信息', () => {
    const store = useMembershipStore()
    const info = store.getPaywallInfo('asset_limit')
    expect(info.title).toBeTruthy()
    expect(info.desc).toContain('5')
  })
})
