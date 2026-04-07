declare const wx: any

import { ref } from 'vue'
import { cloudApi } from '../api/cloud'
import { useAuthStore } from '../stores/useAuthStore'
import { useMembershipStore } from '../stores/useMembershipStore'

export function usePayment() {
  const buying = ref(false)
  const authStore = useAuthStore()
  const membershipStore = useMembershipStore()

  /**
   * 发起支付，返回 true 表示支付并激活成功。
   */
  async function startPayment(plan: 'lifetime', promoCode?: string): Promise<boolean> {
    if (buying.value) return false
    buying.value = true
    try {
      const orderRes = await cloudApi.createOrder(plan, authStore.userId!, promoCode)
      if (orderRes.error || !orderRes.payParams || !orderRes.orderId) {
        uni.showToast({ title: orderRes.error || '创建订单失败', icon: 'none' })
        return false
      }

      await new Promise<void>((resolve, reject) => {
        wx.requestPayment({
          ...orderRes.payParams,
          success: () => resolve(),
          fail: (err: any) => reject(err),
        })
      })

      uni.showLoading({ title: '正在激活...', mask: true })
      const verifyRes = await cloudApi.verifyPayment(orderRes.orderId)
      uni.hideLoading()

      if (verifyRes.error) {
        // pay-notify 可能已异步激活，拉一次会员态再判断
        await membershipStore.fetchMembership()
        if (membershipStore.status === 'vip') {
          uni.vibrateShort({ type: 'heavy' })
          return true
        }
        uni.showToast({ title: verifyRes.error, icon: 'none', duration: 3000 })
        return false
      }

      await membershipStore.fetchMembership()
      uni.vibrateShort({ type: 'heavy' })
      return true
    } catch (err: any) {
      const msg = err?.errMsg ?? ''
      if (!msg.includes('cancel')) {
        uni.showToast({ title: '支付未完成', icon: 'none' })
      }
      return false
    } finally {
      buying.value = false
    }
  }

  return { buying, startPayment }
}
