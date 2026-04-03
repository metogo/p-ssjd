import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePayment } from '../../src/composables/usePayment'
import { useAuthStore } from '../../src/stores/useAuthStore'
import { useMembershipStore } from '../../src/stores/useMembershipStore'

const { mockCreateOrder, mockVerifyPayment, mockFetchMembership } = vi.hoisted(() => ({
  mockCreateOrder: vi.fn(),
  mockVerifyPayment: vi.fn(),
  mockFetchMembership: vi.fn(),
}))

vi.mock('../../src/api/cloud', () => ({
  cloudApi: {
    createOrder: mockCreateOrder,
    verifyPayment: mockVerifyPayment,
  },
}))

vi.mock('../../src/api/supabase', () => ({
  supabase: { auth: { getSession: vi.fn(), setSession: vi.fn(), signOut: vi.fn() } },
  supabaseRestPatch: vi.fn(),
}))

vi.mock('../../src/api/profiles', () => ({ profilesApi: { get: vi.fn(), update: vi.fn() } }))

function setupAuth() {
  const authStore = useAuthStore()
  authStore.session = { access_token: 'tok', refresh_token: 'ref' }
  authStore.profile = { id: 'user-1', display_name: '小明' } as any
}

function setupMembership(status: 'vip' | 'free' = 'free') {
  const membershipStore = useMembershipStore()
  membershipStore.membership = status === 'vip'
    ? { plan_type: 'lifetime', ai_ocr_used_count: 0 } as any
    : null
  membershipStore.fetchMembership = mockFetchMembership
}

// ──────────────────────────────────────────────────────────
describe('usePayment — startPayment', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    setupAuth()
    setupMembership('free')
  })

  it('createOrder 失败时返回 false 并显示 toast', async () => {
    mockCreateOrder.mockResolvedValue({ error: '余额不足', payParams: null, orderId: null })

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
    expect(uni.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '余额不足' }))
  })

  it('createOrder 无 payParams 时返回 false', async () => {
    mockCreateOrder.mockResolvedValue({ error: null, payParams: null, orderId: 'ord-1' })

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
  })

  it('用户取消支付（cancel）时返回 false，不显示 toast', async () => {
    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '123', nonceStr: 'abc', package: 'prepay_id=xxx', signType: 'MD5', paySign: 'yyy' },
      orderId: 'ord-1',
    })
    ;(global as any).wx.requestPayment = vi.fn(({ fail }: any) => {
      fail({ errMsg: 'requestPayment:fail cancel' })
    })

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
    expect(uni.showToast).not.toHaveBeenCalled()
  })

  it('支付失败（非取消）时返回 false 并提示', async () => {
    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '123', nonceStr: 'abc', package: 'prepay_id=xxx', signType: 'MD5', paySign: 'yyy' },
      orderId: 'ord-1',
    })
    ;(global as any).wx.requestPayment = vi.fn(({ fail }: any) => {
      fail({ errMsg: 'requestPayment:fail network error' })
    })

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
    expect(uni.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '支付未完成' }))
  })

  it('支付成功 + verify 成功 → 返回 true，触发振动', async () => {
    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '1', nonceStr: 'x', package: 'y', signType: 'MD5', paySign: 'z' },
      orderId: 'ord-ok',
    })
    ;(global as any).wx.requestPayment = vi.fn(({ success }: any) => success())
    mockVerifyPayment.mockResolvedValue({ error: null })
    mockFetchMembership.mockResolvedValue(undefined)

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(true)
    expect(uni.vibrateShort).toHaveBeenCalledWith({ type: 'heavy' })
  })

  it('verify 失败但 pay-notify 已激活（status=vip）→ 返回 true', async () => {
    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '1', nonceStr: 'x', package: 'y', signType: 'MD5', paySign: 'z' },
      orderId: 'ord-ok',
    })
    ;(global as any).wx.requestPayment = vi.fn(({ success }: any) => success())
    mockVerifyPayment.mockResolvedValue({ error: '查单超时' })
    // fetchMembership 执行后 status 变为 vip
    mockFetchMembership.mockImplementation(async () => {
      const store = useMembershipStore()
      store.membership = { plan_type: 'lifetime', ai_ocr_used_count: 0 } as any
    })

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(true)
  })

  it('verify 失败且 status 仍为 free → 返回 false 并报错', async () => {
    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '1', nonceStr: 'x', package: 'y', signType: 'MD5', paySign: 'z' },
      orderId: 'ord-fail',
    })
    ;(global as any).wx.requestPayment = vi.fn(({ success }: any) => success())
    mockVerifyPayment.mockResolvedValue({ error: '验证失败' })
    mockFetchMembership.mockResolvedValue(undefined) // status 保持 free

    const { startPayment } = usePayment()
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
    expect(uni.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '验证失败' }))
  })

  it('buying 为 true 时，不重复提交', async () => {
    const { buying, startPayment } = usePayment()

    mockCreateOrder.mockResolvedValue({
      error: null,
      payParams: { timeStamp: '1', nonceStr: 'x', package: 'y', signType: 'MD5', paySign: 'z' },
      orderId: 'ord-1',
    })
    ;(global as any).wx.requestPayment = vi.fn() // 不调用 success/fail，让第一次挂起

    // 第一次调用（不 await，让它挂着）
    startPayment('lifetime')
    // 此时 buying 应为 true，第二次调用应立即返回 false
    const result = await startPayment('lifetime')

    expect(result).toBe(false)
    expect(mockCreateOrder).toHaveBeenCalledTimes(1)
  })
})
