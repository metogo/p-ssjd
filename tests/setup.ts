import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, vi } from 'vitest'

// Mock uni global（微信小程序 API）
;(global as any).uni = {
  setStorageSync: vi.fn(),
  getStorageSync: vi.fn().mockReturnValue(''),
  removeStorageSync: vi.fn(),
  showToast: vi.fn(),
  showLoading: vi.fn(),
  hideLoading: vi.fn(),
  vibrateShort: vi.fn(),
}

// Mock wx global（微信支付）
;(global as any).wx = {
  requestPayment: vi.fn(),
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})
