import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '../../src/stores/useAuthStore'

const { mockGetSession, mockSetSession, mockSignOut, mockGetProfile } = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockSetSession: vi.fn(),
  mockSignOut: vi.fn(),
  mockGetProfile: vi.fn(),
}))

vi.mock('../../src/api/supabase', () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      setSession: mockSetSession,
      signOut: mockSignOut,
    },
  },
  supabaseRestPatch: vi.fn(),
}))

vi.mock('../../src/api/cloud', () => ({ cloudApi: {} }))

vi.mock('../../src/api/profiles', () => ({
  profilesApi: {
    get: mockGetProfile,
    update: vi.fn(),
  },
}))

// ──────────────────────────────────────────────────────────
describe('useAuthStore — computed', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('isLoggedIn：session 和 profile 都有时为 true', () => {
    const store = useAuthStore()
    store.session = { access_token: 'tok', refresh_token: 'ref' }
    store.profile = { id: 'user-1', display_name: '小明' } as any
    expect(store.isLoggedIn).toBe(true)
  })

  it('isLoggedIn：无 session 时为 false', () => {
    const store = useAuthStore()
    store.session = null
    store.profile = { id: 'user-1', display_name: '小明' } as any
    expect(store.isLoggedIn).toBe(false)
  })

  it('isLoggedIn：无 profile 时为 false', () => {
    const store = useAuthStore()
    store.session = { access_token: 'tok', refresh_token: 'ref' }
    store.profile = null
    expect(store.isLoggedIn).toBe(false)
  })

  it('userId：返回 profile.id', () => {
    const store = useAuthStore()
    store.profile = { id: 'user-abc', display_name: '小明' } as any
    expect(store.userId).toBe('user-abc')
  })

  it('userId：无 profile 时返回空字符串', () => {
    const store = useAuthStore()
    store.profile = null
    expect(store.userId).toBe('')
  })
  it('displayName：返回 profile.display_name', () => {
    const store = useAuthStore()
    store.profile = { id: '1', display_name: '张三' } as any
    expect(store.displayName).toBe('张三')
  })

  it('displayName：无 profile 时返回"用户"', () => {
    const store = useAuthStore()
    store.profile = null
    expect(store.displayName).toBe('用户')
  })
})

// ──────────────────────────────────────────────────────────
describe('useAuthStore — checkSession', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('SDK 有有效 session，成功恢复登录态', async () => {
    const store = useAuthStore()
    const fakeSession = {
      access_token: 'new-tok',
      refresh_token: 'new-ref',
      user: { id: 'user-1' },
    }
    mockGetSession.mockResolvedValue({ data: { session: fakeSession } })
    mockGetProfile.mockResolvedValue({ id: 'user-1', display_name: '小明' })

    const result = await store.checkSession()

    expect(result).toBe(true)
    expect(store.session?.access_token).toBe('new-tok')
    expect(store.profile?.id).toBe('user-1')
    expect(store.sessionChecked).toBe(true)
  })

  it('SDK 无 session，且无持久化 token → 返回 false，sessionChecked=true', async () => {
    const store = useAuthStore()
    store.session = null
    mockGetSession.mockResolvedValue({ data: { session: null } })

    const result = await store.checkSession()

    expect(result).toBe(false)
    expect(store.isLoggedIn).toBe(false)
    expect(store.sessionChecked).toBe(true)
  })

  it('session 恢复失败时，清空 session 和 profile', async () => {
    const store = useAuthStore()
    store.session = { access_token: 'expired', refresh_token: 'expired-ref' }
    store.profile = { id: 'user-1', display_name: '小明' } as any

    mockGetSession.mockResolvedValue({ data: { session: null } })
    mockSetSession.mockResolvedValue({ data: { session: null }, error: { message: '令牌失效' } })

    const result = await store.checkSession()

    expect(result).toBe(false)
    expect(store.session).toBeNull()
    expect(store.profile).toBeNull()
  })

  it('发生异常时，清空状态并返回 false', async () => {
    const store = useAuthStore()
    store.session = { access_token: 'tok', refresh_token: 'ref' }
    store.profile = { id: 'user-1', display_name: '小明' } as any

    mockGetSession.mockRejectedValue(new Error('网络错误'))

    const result = await store.checkSession()

    expect(result).toBe(false)
    expect(store.session).toBeNull()
    expect(store.profile).toBeNull()
  })
})

// ──────────────────────────────────────────────────────────
describe('useAuthStore — logout', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('登出后清空 session 和 profile', async () => {
    const store = useAuthStore()
    store.session = { access_token: 'tok', refresh_token: 'ref' }
    store.profile = { id: 'user-1', display_name: '小明' } as any
    mockSignOut.mockResolvedValue({})

    await store.logout()

    expect(store.session).toBeNull()
    expect(store.profile).toBeNull()
    expect(store.isLoggedIn).toBe(false)
  })
})
