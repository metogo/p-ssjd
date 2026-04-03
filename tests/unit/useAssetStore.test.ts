import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAssetStore } from '../../src/stores/useAssetStore'
import { useAuthStore } from '../../src/stores/useAuthStore'
import type { Asset } from '../../src/types/database.types'

// ── Mock 外部依赖 ──────────────────────────────────────────
vi.mock('../../src/api/assets', () => ({
  assetsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    softDelete: vi.fn(),
    softDeleteByIds: vi.fn(),
    softDeleteByUser: vi.fn(),
  },
}))

vi.mock('../../src/utils/feedback', () => ({
  onAssetCreatedSuccess: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../src/api/supabase', () => ({
  supabase: { auth: { getSession: vi.fn(), setSession: vi.fn(), signOut: vi.fn() } },
  supabaseRestPatch: vi.fn(),
}))

vi.mock('../../src/api/cloud', () => ({ cloudApi: {} }))
vi.mock('../../src/api/profiles', () => ({ profilesApi: { get: vi.fn(), update: vi.fn() } }))

// ── 辅助函数 ───────────────────────────────────────────────
import { assetsApi } from '../../src/api/assets'

function makeAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: 'asset-1',
    user_id: 'user-1',
    name: '测试资产',
    purchase_price: 1000,
    purchase_date: '2024-01-01',
    preset_lifespan_days: 365,
    expiry_date: null,
    status: 'active',
    source: 'manual',
    deleted_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  } as Asset
}

function setupAuth(userId = 'user-1') {
  const authStore = useAuthStore()
  authStore.profile = { id: userId, display_name: '测试用户' } as any
  authStore.session = { access_token: 'tok', refresh_token: 'ref' }
}

// ──────────────────────────────────────────────────────────
describe('useAssetStore — computed getters', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('priceAssets：只返回有价格的资产', () => {
    const store = useAssetStore()
    store.assets = [
      makeAsset({ id: '1', purchase_price: 500 }),
      makeAsset({ id: '2', purchase_price: null, expiry_date: '2025-12-01' }),
      makeAsset({ id: '3', purchase_price: 0 }),
    ] as any
    expect(store.priceAssets.map(a => a.id)).toEqual(['1'])
  })

  it('expiryAssets：只返回有到期日期且无价格的资产', () => {
    const store = useAssetStore()
    store.assets = [
      makeAsset({ id: '1', purchase_price: 500, expiry_date: '2025-12-01' }),  // 有价格，不算到期列表
      makeAsset({ id: '2', purchase_price: null, expiry_date: '2025-12-01' }), // 纯到期
      makeAsset({ id: '3', purchase_price: null, expiry_date: null }),           // 无日期
    ] as any
    expect(store.expiryAssets.map(a => a.id)).toEqual(['2'])
  })
})

// ──────────────────────────────────────────────────────────
describe('useAssetStore — clearAllAssets【核心防回归】', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('只删除有价格的资产，保留纯到期记录', async () => {
    setupAuth()
    const store = useAssetStore()
    const priceAsset = makeAsset({ id: 'price-1', purchase_price: 1000, expiry_date: null })
    const expiryOnly = makeAsset({ id: 'expiry-1', purchase_price: null, expiry_date: '2025-12-01' })
    store.assets = [priceAsset, expiryOnly] as any

    vi.mocked(assetsApi.softDeleteByIds).mockResolvedValue(undefined as any)

    await store.clearAllAssets()

    // API 只被调用一次，且只传入有价格的资产 ID
    expect(assetsApi.softDeleteByIds).toHaveBeenCalledOnce()
    expect(assetsApi.softDeleteByIds).toHaveBeenCalledWith(['price-1'])

    // 本地状态：有价格的被删除，到期记录保留
    expect(store.assets.map(a => a.id)).toEqual(['expiry-1'])
  })

  it('没有有价格的资产时，不调用 API', async () => {
    setupAuth()
    const store = useAssetStore()
    store.assets = [
      makeAsset({ id: 'expiry-1', purchase_price: null, expiry_date: '2025-12-01' }),
    ] as any

    await store.clearAllAssets()

    expect(assetsApi.softDeleteByIds).not.toHaveBeenCalled()
    expect(store.assets).toHaveLength(1)
  })

  it('没有 userId 时，直接返回，不操作数据', async () => {
    const authStore = useAuthStore()
    authStore.profile = null
    authStore.session = null
    const store = useAssetStore()
    store.assets = [makeAsset({ id: '1' })] as any

    await store.clearAllAssets()

    expect(assetsApi.softDeleteByIds).not.toHaveBeenCalled()
    expect(store.assets).toHaveLength(1)
  })

  it('多个有价格资产全部删除', async () => {
    setupAuth()
    const store = useAssetStore()
    store.assets = [
      makeAsset({ id: 'p1', purchase_price: 100 }),
      makeAsset({ id: 'p2', purchase_price: 200 }),
      makeAsset({ id: 'e1', purchase_price: null, expiry_date: '2025-01-01' }),
    ] as any

    vi.mocked(assetsApi.softDeleteByIds).mockResolvedValue(undefined as any)

    await store.clearAllAssets()

    expect(assetsApi.softDeleteByIds).toHaveBeenCalledWith(['p1', 'p2'])
    expect(store.assets.map(a => a.id)).toEqual(['e1'])
  })
})

// ──────────────────────────────────────────────────────────
describe('useAssetStore — deleteAsset', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('删除指定 ID，从本地列表移除', async () => {
    const store = useAssetStore()
    store.assets = [makeAsset({ id: '1' }), makeAsset({ id: '2' })] as any
    vi.mocked(assetsApi.softDelete).mockResolvedValue(undefined as any)

    await store.deleteAsset('1')

    expect(store.assets.map(a => a.id)).toEqual(['2'])
  })
})

// ──────────────────────────────────────────────────────────
describe('useAssetStore — clearLocalCache', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('清空本地缓存，不调用 API', () => {
    const store = useAssetStore()
    store.assets = [makeAsset()] as any

    store.clearLocalCache()

    expect(store.assets).toHaveLength(0)
    expect(store.error).toBeNull()
    expect(assetsApi.softDeleteByIds).not.toHaveBeenCalled()
  })
})

// ──────────────────────────────────────────────────────────
describe('useAssetStore — getExpiryInfo', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('无到期日期时返回 null', () => {
    const store = useAssetStore()
    expect(store.getExpiryInfo(makeAsset({ expiry_date: null }))).toBeNull()
  })

  it('urgency: expired — 已过期', () => {
    const store = useAssetStore()
    const info = store.getExpiryInfo(makeAsset({ expiry_date: '2020-01-01', purchase_date: '2019-01-01' }))
    expect(info?.urgency).toBe('expired')
  })

  it('urgency: danger — 30天内到期', () => {
    const store = useAssetStore()
    const soon = new Date()
    soon.setDate(soon.getDate() + 15)
    const dateStr = soon.toISOString().slice(0, 10)
    const info = store.getExpiryInfo(makeAsset({ expiry_date: dateStr, purchase_date: '2024-01-01' }))
    expect(info?.urgency).toBe('danger')
  })

  it('urgency: safe — 90天以上', () => {
    const store = useAssetStore()
    const future = new Date()
    future.setDate(future.getDate() + 120)
    const dateStr = future.toISOString().slice(0, 10)
    const info = store.getExpiryInfo(makeAsset({ expiry_date: dateStr, purchase_date: '2024-01-01' }))
    expect(info?.urgency).toBe('safe')
  })
})
