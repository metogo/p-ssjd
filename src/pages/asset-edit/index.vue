<template>
  <view class="edit-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <view v-if="loading" class="loading-hint">加载中...</view>

    <template v-else-if="asset">
      <scroll-view class="form-scroll" scroll-y>
        <view class="form-body">

          <!-- ══ 封面图（暂隐藏，见 ENABLE_EDIT_PAGE_COVER） ══ -->
          <view v-if="ENABLE_EDIT_PAGE_COVER" class="section-card img-card" @tap="chooseImage">
            <image
              v-if="previewImage"
              :src="previewImage"
              class="img-preview"
              mode="aspectFill"
            />
            <view v-else class="img-placeholder">
              <view class="ph-icon-wrap">
                <view class="ph-camera-body">
                  <view class="ph-lens-outer">
                    <view class="ph-lens-inner" />
                  </view>
                </view>
              </view>
              <text class="img-placeholder-text">点击添加封面图片</text>
            </view>
            <view v-if="previewImage" class="img-change-hint">
              <text>点击更换</text>
            </view>
          </view>

          <!-- ══ 基本信息卡片 ══ -->
          <view class="section-card">
            <view class="card-section-title">基本信息</view>

            <!-- 名称 -->
            <view class="form-row form-row-name" :class="{ 'form-row-error': errors.name }">
              <view class="name-top-row">
                <text class="form-row-label">名称 <text class="required">*</text></text>
                <text class="name-counter">{{ form.name.length }}/50</text>
              </view>
              <input
                v-model="form.name"
                class="name-input"
                placeholder="请输入名称"
                maxlength="50"
              />
            </view>
            <text v-if="errors.name" class="field-error-msg">{{ errors.name }}</text>

            <view class="row-divider" />

            <!-- 分类 -->
            <view class="form-row">
              <text class="form-row-label">分类</text>
              <input
                v-model="form.category"
                class="form-row-input"
                placeholder="选填，如：数码、家居"
                maxlength="20"
              />
            </view>
          </view>

          <!-- ══ 成本信息卡片 ══ -->
          <view class="section-card">
            <view class="card-section-title">成本信息</view>

            <!-- 购入金额 -->
            <view class="form-row" :class="{ 'form-row-error': errors.price }">
              <text class="form-row-label">购入金额</text>
              <view class="form-row-right">
                <input
                  v-model="form.priceStr"
                  class="form-row-input align-right"
                  type="digit"
                  placeholder="选填"
                />
                <text class="form-row-unit">元</text>
              </view>
            </view>
            <text v-if="errors.price" class="field-error-msg">{{ errors.price }}</text>

            <view class="row-divider" />

            <!-- 购入日期 -->
            <view class="form-row">
              <text class="form-row-label">购入日期</text>
              <picker class="picker-wrap" mode="date" :value="form.purchaseDate || todayStr" @change="(e:any) => form.purchaseDate = e.detail.value">
                <view class="form-row-picker" :class="{ 'picker-placeholder': !form.purchaseDate }">
                  <text class="picker-val">{{ form.purchaseDate || '选填' }}</text>
                  <text class="picker-arrow">›</text>
                </view>
              </picker>
            </view>

            <view class="row-divider" />

            <!-- 预设寿命 -->
            <view class="form-row">
              <text class="form-row-label">预设寿命</text>
              <view class="form-row-right">
                <input
                  v-model="form.lifespanStr"
                  class="form-row-input align-right"
                  type="number"
                  placeholder="选填"
                />
                <text class="form-row-unit">天</text>
              </view>
            </view>

            <!-- 寿命换算提示 -->
            <view v-if="lifespanHint" class="lifespan-hint">
              <text>≈ {{ lifespanHint }}</text>
            </view>
          </view>

        </view>
      </scroll-view>

      <view class="submit-bar">
        <button class="submit-btn" :loading="saving" @tap="handleSave">保存修改</button>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { assetsApi } from '../../api/assets'
import { uploadAssetImage } from '../../api/storage'
import type { Asset } from '../../types/database.types'
import type { UpdateAssetInput } from '../../types/api'
import dayjs from 'dayjs'

/** 与录入页一致：真机封面上传不稳定，暂关闭编辑页封面；改 true 可恢复 */
const ENABLE_EDIT_PAGE_COVER = false

const assetStore = useAssetStore()
const authStore = useAuthStore()
const statusBarH = ref(0)
const loading = ref(true)
const saving = ref(false)
const asset = ref<Asset | null>(null)
const assetId = ref('')
const localImagePath = ref('')
const todayStr = dayjs().format('YYYY-MM-DD')

const form = reactive({
  name: '',
  category: '',
  priceStr: '',
  purchaseDate: '',
  lifespanStr: '',
})
const errors = reactive({ name: '', price: '' })

const previewImage = computed(() => localImagePath.value || asset.value?.image_url || '')
const lifespanHint = computed(() => {
  const d = parseInt(form.lifespanStr)
  if (!d || d <= 0) return ''
  if (d >= 365) {
    const years = (d / 365).toFixed(1).replace(/\.0$/, '')
    return `${years} 年`
  }
  if (d >= 30) {
    const months = Math.round(d / 30)
    return `${months} 个月`
  }
  return `${d} 天`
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
  if (found) {
    form.name = found.name
    form.category = (found as any).category ?? ''
    form.priceStr = found.purchase_price != null ? String(found.purchase_price) : ''
    form.purchaseDate = found.purchase_date ?? ''
    form.lifespanStr = found.preset_lifespan_days != null ? String(found.preset_lifespan_days) : ''
  }
  loading.value = false
})

function chooseImage() {
  if (!ENABLE_EDIT_PAGE_COVER) return
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) { localImagePath.value = res.tempFilePaths[0] },
  })
}

function validate(): boolean {
  errors.name = form.name.trim() ? '' : '请填写名称'
  const price = parseFloat(form.priceStr)
  // 金额选填：有填写时才校验格式
  errors.price = (form.priceStr && (isNaN(price) || price <= 0)) ? '请填写有效的金额' : ''
  return !errors.name && !errors.price
}

async function handleSave() {
  if (!validate()) return
  saving.value = true
  try {
    const price = parseFloat(form.priceStr)
    const hasValidPrice = form.priceStr && !isNaN(price) && price > 0

    const payload: UpdateAssetInput = {
      name: form.name.trim(),
      purchase_price: hasValidPrice ? price : null,
      purchase_date: form.purchaseDate || null,
      preset_lifespan_days: hasValidPrice ? (parseInt(form.lifespanStr) || 730) : null,
      category: form.category.trim() || null,
    }

    if (ENABLE_EDIT_PAGE_COVER && localImagePath.value) {
      try {
        uni.showLoading({ title: '上传图片...', mask: true })
        payload.image_url = await uploadAssetImage(
          localImagePath.value,
          authStore.userId,
        )
        uni.hideLoading()
      } catch {
        uni.hideLoading()
        uni.showToast({ title: '图片上传失败，将跳过', icon: 'none', duration: 2000 })
      }
    }

    await assetStore.updateAsset(assetId.value, payload)
    uni.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 800)
  } catch {
    // error handled by api layer
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.edit-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
}

.loading-hint {
  color: $color-text-secondary;
  text-align: center;
  padding: $spacing-xl;
}

.form-scroll { flex: 1; }

.form-body {
  padding: $spacing-md $spacing-page 160rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

/* ══ 卡片基础 ══ */
.section-card {
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
  overflow: hidden;
}

.card-section-title {
  font-size: 24rpx;
  font-weight: 700;
  color: $color-text-secondary;
  padding: 24rpx 32rpx 16rpx;
  letter-spacing: 0.5rpx;
}

/* ══ 封面图区 ══ */
.img-card {
  position: relative;
  width: 100%;
  height: 280rpx;
}

.img-preview {
  width: 100%;
  height: 100%;
}

.img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  background: $color-bg-card;
}

.ph-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-camera-body {
  width: 72rpx;
  height: 58rpx;
  background: $color-mist;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-lens-outer {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: $color-bg-base;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-lens-inner {
  width: 22rpx;
  height: 22rpx;
  border-radius: 50%;
  background: $color-mist;
}

.img-placeholder-text {
  font-size: $font-small;
  color: $color-text-secondary;
}

.img-change-hint {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 14rpx;
  background: linear-gradient(transparent, rgba(0,0,0,0.4));
  text-align: center;
  font-size: $font-small;
  color: rgba(255,255,255,0.9);
}

/* ══ 表单行 ══ */
.form-row {
  display: flex;
  align-items: center;
  min-height: 96rpx;
  padding: 0 32rpx;
  gap: 16rpx;

  &.form-row-error .form-row-label { color: $color-alert; }
}

.form-row-label {
  font-size: $font-body;
  color: $color-text-primary;
  flex-shrink: 0;
  width: 140rpx;
}

.required { color: $color-alert; }

.form-row-input {
  flex: 1;
  font-size: $font-body;
  color: $color-text-primary;
  text-align: right;

  &.align-right { text-align: right; }
}

/* 名称输入区 */
.form-row-name {
  flex-direction: column;
  align-items: stretch;
  padding: 20rpx 32rpx;
  gap: 12rpx;
  min-height: unset;
  height: auto;
}

.name-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.name-counter {
  font-size: 20rpx;
  color: $color-text-secondary;
  opacity: 0.6;
}

.name-input {
  width: 100%;
  height: 72rpx;
  font-size: $font-body;
  color: $color-text-primary;
  background: $color-bg-base;
  border-radius: 12rpx;
  padding: 0 20rpx;
  box-sizing: border-box;
}

.form-row-right {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
}

.form-row-unit {
  font-size: $font-small;
  color: $color-text-secondary;
  flex-shrink: 0;
}

/* picker 撑满剩余宽度 */
.picker-wrap {
  flex: 1;
}

.form-row-picker {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
  font-size: $font-body;
  color: $color-text-primary;

  &.picker-placeholder { color: $color-text-secondary; }
}

.picker-val { flex: 1; text-align: right; }

.picker-arrow {
  font-size: 32rpx;
  color: $color-mist;
  line-height: 1;
  flex-shrink: 0;
}

.row-divider {
  height: 1rpx;
  background: $color-mist;
  margin: 0 32rpx;
  opacity: 0.6;
}

.field-error-msg {
  font-size: $font-small;
  color: $color-alert;
  padding: 0 32rpx 12rpx;
  display: block;
}

/* 寿命换算提示 */
.lifespan-hint {
  padding: 0 32rpx 20rpx;
  text {
    font-size: $font-small;
    color: $color-forest;
    opacity: 0.8;
  }
}

/* ══ 底部保存按钮 ══ */
.submit-bar {
  position: fixed;
  bottom: env(safe-area-inset-bottom);
  left: 0;
  right: 0;
  padding: $spacing-md $spacing-page;
  background: linear-gradient(to top, $color-bg-base 80%, transparent);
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
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
}
</style>
