import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { assetsApi } from '../api/assets'
import { calcCPD, calcResidualValue, calcConsumedPercent, calcHeldDays, parseDateToLocalMs } from '../utils/cpd'
import { onAssetCreatedSuccess } from '../utils/feedback'
import { useAuthStore } from './useAuthStore'
import type { Asset } from '../types/database.types'
import type { CreateAssetInput, UpdateAssetInput } from '../types/api'
import type { AssetCPDInfo, AssetExpiryInfo } from '../types/app'

function hasPrice(a: Asset): boolean {
  return a.purchase_price != null && a.purchase_price > 0
}
function hasLifespan(a: Asset): boolean {
  return a.preset_lifespan_days != null && a.preset_lifespan_days > 0
}

export const useAssetStore = defineStore('asset', () => {
  // State
  const assets = ref<Asset[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const totalResidualValue = computed(() => {
    return assets.value
      .filter(a => a.status !== 'sold' && a.status !== 'scrapped' && hasPrice(a) && hasLifespan(a) && !!a.purchase_date)
      .reduce((sum, a) => {
        const days = calcHeldDays(a.purchase_date!)
        const cpd = calcCPD(a.purchase_price!, a.preset_lifespan_days!)
        return sum + calcResidualValue(a.purchase_price!, cpd, days)
      }, 0)
  })

  const todayCPD = computed(() => {
    return assets.value
      .filter(a => a.status === 'active' && hasPrice(a) && hasLifespan(a) && !!a.purchase_date)
      .reduce((sum, a) => sum + calcCPD(a.purchase_price!, a.preset_lifespan_days!), 0)
  })

  const priceAssets = computed(() => assets.value.filter(a => hasPrice(a)))
  const expiryAssets = computed(() => assets.value.filter(a => !!a.expiry_date && !hasPrice(a)))

  const expiringAssets = computed(() => {
    const now = new Date().setHours(0, 0, 0, 0)
    return assets.value
      .filter(a => a.expiry_date && a.status !== 'sold' && a.status !== 'scrapped' && !a.deleted_at)
      .map(a => {
        const expMs = parseDateToLocalMs(a.expiry_date!)
        const daysRemaining = Math.ceil((expMs - now) / (1000 * 60 * 60 * 24))
        return { asset: a, daysRemaining }
      })
      .filter(e => e.daysRemaining <= 90 && e.daysRemaining > -180)
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
  })

  // Actions
  async function fetchAssets(): Promise<void> {
    const authStore = useAuthStore()
    if (!authStore.userId) return
    loading.value = true
    error.value = null
    try {
      const all = await assetsApi.list(authStore.userId)
      // 微信小程序 URL polyfill bug 可能导致 .is('deleted_at', null) 过滤丢失，
      // 客户端兜底过滤确保已删除资产不会出现在列表中
      assets.value = all.filter(a => !a.deleted_at)
    } catch (e: any) {
      error.value = e?.message ?? '加载失败'
    } finally {
      loading.value = false
    }
  }

  async function createAsset(data: CreateAssetInput): Promise<Asset> {
    const authStore = useAuthStore()
    loading.value = true
    error.value = null
    try {
      const newAsset = await assetsApi.create({ ...data, user_id: authStore.userId })
      assets.value.unshift(newAsset)
      await onAssetCreatedSuccess()
      return newAsset
    } catch (e: any) {
      error.value = e?.message ?? '录入失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function updateAsset(id: string, data: UpdateAssetInput): Promise<void> {
    const idx = assets.value.findIndex(a => a.id === id)
    // 乐观更新：先把 patch 的字段合并到本地，保证 image_url 等字段立即反映
    if (idx !== -1) assets.value[idx] = { ...assets.value[idx], ...data } as any
    try {
      const updated = await assetsApi.update(id, data)
      const row = Array.isArray(updated) ? (updated as unknown as Asset[])[0] : updated
      // 与本地合并：避免 PATCH 返回形态异常或字段不全时丢掉刚写入的 image_url 等
      if (idx !== -1 && row && typeof row === 'object' && 'id' in row && row.id) {
        assets.value[idx] = { ...assets.value[idx], ...row } as Asset
      }
    } catch (e) {
      // 回滚乐观更新
      if (idx !== -1) await fetchAssets()
      throw e
    }
  }

  async function deleteAsset(id: string): Promise<void> {
    await assetsApi.softDelete(id)
    assets.value = assets.value.filter(a => a.id !== id)
  }

  async function clearAllAssets(): Promise<void> {
    const authStore = useAuthStore()
    if (!authStore.userId) return
    // 只删除有价格的资产，保留纯到期追踪记录（expiry_date 但无 purchase_price）
    const ids = assets.value.filter(a => hasPrice(a)).map(a => a.id)
    if (!ids.length) return
    await assetsApi.softDeleteByIds(ids)
    const idSet = new Set(ids)
    assets.value = assets.value.filter(a => !idSet.has(a.id))
  }

  async function clearExpiryAssets(ids: string[]): Promise<void> {
    if (!ids.length) return
    await assetsApi.softDeleteByIds(ids)
    const idSet = new Set(ids)
    assets.value = assets.value.filter(a => !idSet.has(a.id))
  }

  function clearLocalCache(): void {
    assets.value = []
    error.value = null
  }

  function getCPDInfo(asset: Asset): AssetCPDInfo {
    if (!hasPrice(asset) || !hasLifespan(asset) || !asset.purchase_date) {
      return { cpd: 0, residualValue: 0, consumedPercent: 0, heldDays: 0 }
    }
    const heldDays = calcHeldDays(asset.purchase_date)
    const cpd = calcCPD(asset.purchase_price!, asset.preset_lifespan_days!)
    return {
      cpd,
      residualValue: calcResidualValue(asset.purchase_price!, cpd, heldDays),
      consumedPercent: calcConsumedPercent(heldDays, asset.preset_lifespan_days!),
      heldDays,
    }
  }

  function getExpiryInfo(asset: Asset): AssetExpiryInfo | null {
    if (!asset.expiry_date) return null
    const now = new Date().setHours(0, 0, 0, 0)
    const expMs = parseDateToLocalMs(asset.expiry_date)
    const daysRemaining = Math.ceil((expMs - now) / (1000 * 60 * 60 * 24))
    // 优先用生产日期（purchase_date）作为进度起点，其次用记录创建时间
    const startStr = asset.purchase_date || asset.created_at
    // purchase_date 是纯日期字符串，created_at 是 ISO 时间戳，均用本地时间零点
    const startMs = startStr.length === 10
      ? parseDateToLocalMs(startStr)
      : new Date(startStr).setHours(0, 0, 0, 0)
    const totalDays = Math.max(1, Math.ceil((expMs - startMs) / (1000 * 60 * 60 * 24)))
    const elapsed = totalDays - daysRemaining
    const consumedPercent = Math.min(100, Math.max(0, Math.round((elapsed / totalDays) * 100)))
    let urgency: AssetExpiryInfo['urgency'] = 'safe'
    if (daysRemaining <= 0) urgency = 'expired'
    else if (daysRemaining <= 30) urgency = 'danger'
    else if (daysRemaining <= 90) urgency = 'warning'
    return { daysRemaining, totalDays, consumedPercent, urgency }
  }

  const aiRecognizedCount = computed(() =>
    assets.value.filter(a => a.source === 'ai_ocr' || a.source === 'ai_text').length
  )

  return {
    assets, loading, error,
    totalResidualValue, todayCPD, priceAssets, expiryAssets, expiringAssets, aiRecognizedCount,
    fetchAssets, createAsset, updateAsset, deleteAsset, clearAllAssets, clearExpiryAssets, clearLocalCache, getCPDInfo, getExpiryInfo,
  }
  // 资产数据不持久化：每次启动重新拉取，避免超出小程序 storage 10MB 限制
})
