import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'

export function createApp() {
  const app = createSSRApp(App)
  const pinia = createPinia()

  // 注册持久化插件
  // 注意：各 Store 需在 persist 配置中单独指定 storage
  // 使用 uni.getStorageSync/setStorageSync 替代 localStorage（微信小程序不支持 localStorage）
  pinia.use(piniaPluginPersistedstate)

  app.use(pinia)

  return { app }
}
