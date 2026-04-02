<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { useAuthStore } from './stores/useAuthStore'
import { useMembershipStore } from './stores/useMembershipStore'

declare const wx: any

onLaunch(() => {
  const cloudEnv = import.meta.env.VITE_WX_CLOUD_ENV as string | undefined
  if (cloudEnv && !cloudEnv.includes('placeholder')) {
    wx.cloud.init({ env: cloudEnv, traceUser: true })
  } else {
    console.warn('[Cloud] VITE_WX_CLOUD_ENV 未配置，云函数将不可用')
  }

  setTimeout(async () => {
    const authStore = useAuthStore()
    const membershipStore = useMembershipStore()
    try {
      const loggedIn = await authStore.checkSession()
      if (loggedIn) {
        membershipStore.fetchMembership()
      }
    } catch {
      console.log('[App] session 检查失败，以游客模式继续')
    }
  }, 0)
})
</script>

<style>
@import './assets/icons/remixicon.css';
</style>

<style lang="scss">
page {
  background-color: $color-bg-base;
  box-sizing: border-box;
}

.safe-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
