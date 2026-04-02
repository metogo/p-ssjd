import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUIStore = defineStore('ui', () => {
  const loading = ref(false)
  const toastVisible = ref(false)

  function showError(message: string) {
    uni.showToast({ title: message, icon: 'none', duration: 2500 })
  }

  function showSuccess(message: string) {
    uni.showToast({ title: message, icon: 'success', duration: 1500 })
  }

  function setLoading(val: boolean) {
    loading.value = val
    if (val) {
      uni.showLoading({ title: '加载中...', mask: true })
    } else {
      uni.hideLoading()
    }
  }

  return { loading, toastVisible, showError, showSuccess, setLoading }
})
