<template>
  <view class="lifecycle-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <view v-if="loading" class="loading-hint">加载中...</view>

    <template v-else-if="asset">
      <!-- 资产信息头 -->
      <view class="asset-header">
        <view class="header-icon-wrap">
          <view class="header-icon">
            <text class="header-icon-text">{{ asset.name.charAt(0) }}</text>
          </view>
        </view>
        <view class="header-info">
          <text class="asset-name">{{ asset.name }}</text>
          <view class="status-badge" :class="'st-' + asset.status">
            <text class="status-dot"></text>
            <text class="status-text">{{ statusLabel }}</text>
          </view>
        </view>
      </view>

      <!-- 状态选择 -->
      <view class="section">
        <text class="section-title">变更状态</text>
        <view class="status-grid">
          <view
            v-for="opt in statusOptions"
            :key="opt.value"
            class="status-card"
            :class="{
              selected: selectedStatus === opt.value,
              current: asset.status === opt.value
            }"
            @tap="selectStatus(opt.value)"
          >
            <view class="card-icon" :class="'icon-' + opt.value">
              <text class="icon-symbol">{{ opt.icon }}</text>
            </view>
            <text class="card-label">{{ opt.label }}</text>
            <view v-if="asset.status === opt.value" class="current-tag">
              <text class="current-tag-text">当前</text>
            </view>
            <view v-else-if="selectedStatus === opt.value" class="check-mark">
              <text class="check-text">✓</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 出售价格（仅 sold 显示） -->
      <view v-if="selectedStatus === 'sold'" class="section sale-section">
        <text class="section-title">出售金额</text>
        <view class="price-input-wrap">
          <text class="price-prefix">¥</text>
          <input
            v-model="salePriceStr"
            class="price-input"
            type="digit"
            placeholder="选填，填写实际出售金额"
          />
        </view>
        <view v-if="saleNote" class="sale-note-wrap">
          <text class="sale-note-icon">{{ saleCostPositive ? '📉' : '📈' }}</text>
          <text class="sale-note">{{ saleNote }}</text>
        </view>
      </view>

      <!-- 提交按钮 -->
      <view class="submit-area">
        <button
          class="submit-btn"
          :disabled="selectedStatus === asset.status"
          :loading="saving"
          @tap="handleSave"
        >
          确认变更
        </button>
        <button class="cancel-btn" @tap="goBack">取消</button>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useAssetStore } from '../../stores/useAssetStore'
import { assetsApi } from '../../api/assets'
import type { Asset } from '../../types/database.types'
import type { AssetStatus } from '../../types/app'
import type { UpdateAssetInput } from '../../types/api'

const assetStore = useAssetStore()
const statusBarH = ref(0)
const loading = ref(true)
const saving = ref(false)
const asset = ref<Asset | null>(null)
const selectedStatus = ref<AssetStatus>('active')
const salePriceStr = ref('')
const assetId = ref('')

const statusOptions: { value: AssetStatus; label: string; icon: string }[] = [
  { value: 'active', label: '使用中', icon: '⚡' },
  { value: 'idle', label: '闲置', icon: '💤' },
  { value: 'sold', label: '已出售', icon: '💴' },
  { value: 'scrapped', label: '已报废', icon: '♻️' },
]

const statusLabelMap: Record<AssetStatus, string> = {
  active: '使用中',
  idle: '闲置中',
  sold: '已出售',
  scrapped: '已报废',
}

const statusLabel = computed(() => statusLabelMap[asset.value?.status ?? 'active'])

const saleNote = computed(() => {
  if (selectedStatus.value !== 'sold' || !salePriceStr.value) return ''
  const salePrice = parseFloat(salePriceStr.value)
  if (isNaN(salePrice) || !asset.value) return ''
  const cost = asset.value.purchase_price - salePrice
  if (cost > 0) return `实际使用成本 ¥${cost.toFixed(2)}`
  return `溢价收回 ¥${Math.abs(cost).toFixed(2)}`
})

const saleCostPositive = computed(() => {
  if (!salePriceStr.value || !asset.value) return true
  return asset.value.purchase_price > parseFloat(salePriceStr.value)
})

onLoad(async (options) => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
  const id = decodeURIComponent(options?.id ?? '')
  assetId.value = id
  if (!id) { uni.navigateBack(); return }

  let found: Asset | undefined = assetStore.assets.find(a => a.id === id)
  if (!found) {
    try { found = await assetsApi.getById(id) } catch { loading.value = false; return }
  }
  asset.value = found ?? null
  if (found) selectedStatus.value = found.status as AssetStatus
  loading.value = false
})

function selectStatus(status: AssetStatus) {
  selectedStatus.value = status
}

function goBack() { uni.navigateBack() }

async function handleSave() {
  if (!asset.value || selectedStatus.value === asset.value.status) return
  saving.value = true
  try {
    const updateData: UpdateAssetInput = { status: selectedStatus.value }
    if (selectedStatus.value === 'sold' && salePriceStr.value) {
      const sp = parseFloat(salePriceStr.value)
      if (!isNaN(sp) && sp >= 0) updateData.sale_price = sp
    }
    await assetStore.updateAsset(assetId.value, updateData)
    uni.showToast({ title: '状态已更新', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 1000)
  } catch {
    // error shown by store/api
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.lifecycle-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  padding: $spacing-md $spacing-page;
  display: flex;
  flex-direction: column;
  gap: 28rpx;
}

.loading-hint {
  color: $color-text-secondary;
  text-align: center;
  padding: $spacing-xl;
}

/* ── 资产信息头 ── */
.asset-header {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 28rpx 24rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: $card-shadow;
}
.header-icon-wrap { flex-shrink: 0; }
.header-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, $color-forest, #588157);
  display: flex;
  align-items: center;
  justify-content: center;
}
.header-icon-text {
  font-size: 32rpx;
  font-weight: 700;
  color: #fff;
}
.header-info {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.asset-name {
  font-size: 32rpx;
  font-weight: 700;
  color: $color-text-primary;
}
.status-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: #A3B18A;
}
.st-idle .status-dot { background-color: #D4A373; }
.st-sold .status-dot { background-color: #7B6B52; }
.st-scrapped .status-dot { background-color: #999; }
.status-text {
  font-size: $font-small;
  color: $color-text-secondary;
}

/* ── 状态选择 ── */
.section { display: flex; flex-direction: column; gap: 16rpx; }
.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  padding-left: 4rpx;
}

.status-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.status-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  padding: 28rpx 16rpx 24rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  border: 2rpx solid transparent;
  box-shadow: $card-shadow;

  &.selected {
    border-color: $color-forest;
    background-color: rgba(58, 90, 64, 0.04);
  }
  &.current {
    opacity: 0.55;
  }
}

.card-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.icon-active  { background-color: rgba(88, 129, 87, 0.12); }
.icon-idle    { background-color: rgba(212, 163, 115, 0.12); }
.icon-sold    { background-color: rgba(123, 107, 82, 0.12); }
.icon-scrapped { background-color: rgba(153, 153, 153, 0.12); }

.icon-symbol { font-size: 32rpx; }
.card-label {
  font-size: $font-body;
  font-weight: 500;
  color: $color-text-primary;
}

.current-tag {
  position: absolute;
  top: 12rpx;
  right: 12rpx;
  background-color: $color-mist;
  padding: 2rpx 12rpx;
  border-radius: $radius-full;
}
.current-tag-text {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.check-mark {
  position: absolute;
  top: 12rpx;
  right: 12rpx;
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background-color: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
}
.check-text {
  font-size: 20rpx;
  color: #fff;
  font-weight: 700;
}

/* ── 出售金额 ── */
.sale-section {
  background-color: $color-bg-card;
  border-radius: $radius-card;
  padding: 24rpx;
  box-shadow: $card-shadow;
}
.price-input-wrap {
  display: flex;
  align-items: center;
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  background-color: $color-bg-base;
}
.price-prefix {
  font-size: 32rpx;
  font-weight: 600;
  color: $color-text-primary;
  margin-right: 8rpx;
}
.price-input {
  flex: 1;
  height: 100%;
  font-size: $font-body;
  color: $color-text-primary;
  border: none;
  background: none;
}
.sale-note-wrap {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-top: 12rpx;
}
.sale-note-icon { font-size: 24rpx; }
.sale-note {
  font-size: $font-small;
  color: $color-text-secondary;
}

/* ── 提交按钮 ── */
.submit-area {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  margin-top: auto;
  padding: 0 $spacing-page;
  padding-bottom: calc(#{$spacing-lg} + env(safe-area-inset-bottom));
}

.submit-btn {
  width: 100%;
  height: 96rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: #fff;
  font-size: $font-body;
  font-weight: 600;
  border: none;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  &[disabled] { opacity: 0.35; }
  &::after { border: none; }
}

.cancel-btn {
  width: 100%;
  height: 88rpx;
  border-radius: $radius-btn;
  background: none;
  border: 2rpx solid $color-mist;
  color: $color-text-secondary;
  font-size: $font-body;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}
</style>
