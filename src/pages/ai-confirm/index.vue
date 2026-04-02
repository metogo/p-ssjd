<template>
  <view class="confirm-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <!-- 识别中骨架屏 -->
    <view v-if="recognizing" class="skeleton-block">
      <view class="skeleton-title" />
      <view class="skeleton-row" />
      <view class="skeleton-row short" />
      <text class="skeleton-hint">AI 正在识别...</text>
    </view>

    <!-- 识别失败 -->
    <view v-else-if="ocrFailed" class="fail-block">
      <text class="fail-text">识别遇到了困难</text>
      <view class="fail-btns">
        <button class="btn-secondary" @tap="retryOcr">重试</button>
        <button class="btn-primary" @tap="switchManual">切换手动录入</button>
      </view>
    </view>

    <!-- 确认表单 -->
    <scroll-view v-else class="form-scroll" scroll-y>
      <view class="form-body">
        <text class="page-desc">请确认 AI 识别的信息，低置信度字段用黄色标注</text>

        <!-- 物品封面图 -->
        <view class="img-picker" @tap="chooseImage">
          <image
            v-if="localImagePath"
            :src="localImagePath"
            class="img-preview"
            mode="aspectFill"
          />
          <view v-else class="img-placeholder">
            <view class="ph-camera">
              <view class="ph-bump"></view>
              <view class="ph-lens-outer">
                <view class="ph-lens-inner"></view>
              </view>
            </view>
            <text class="img-placeholder-text">点击添加封面图片（选填）</text>
          </view>
          <view v-if="localImagePath" class="img-change-hint">
            <text>点击更换图片</text>
          </view>
        </view>

        <!-- 商品名称 -->
        <view class="field-block">
          <view class="field-header">
            <text class="field-label">商品名称 <text class="required">*</text></text>
            <view v-if="form.nameConf === 'low'" class="conf-badge">⚠️ 请确认</view>
          </view>
          <input
            v-model="form.name"
            class="field-input"
            :class="{ 'low-conf': form.nameConf === 'low', error: errors.name }"
            placeholder="商品名称"
          />
          <text v-if="errors.name" class="field-error">{{ errors.name }}</text>
        </view>

        <!-- 购入金额 -->
        <view class="field-block">
          <view class="field-header">
            <text class="field-label">购入金额（元）<text class="required">*</text></text>
            <view v-if="form.priceConf === 'low'" class="conf-badge">⚠️ 请确认</view>
          </view>
          <input
            v-model="form.priceStr"
            class="field-input"
            :class="{ 'low-conf': form.priceConf === 'low', error: errors.price }"
            type="digit"
            placeholder="实付金额"
          />
          <text v-if="errors.price" class="field-error">{{ errors.price }}</text>
        </view>

        <!-- 购入日期 -->
        <view class="field-block">
          <view class="field-header">
            <text class="field-label">购入日期 <text class="required">*</text></text>
            <view v-if="form.dateConf === 'low'" class="conf-badge">⚠️ 请确认</view>
          </view>
          <picker mode="date" :value="form.purchaseDate" @change="onDateChange">
            <view class="field-picker" :class="{ 'low-conf': form.dateConf === 'low' }">
              {{ form.purchaseDate || '选择日期' }}
            </view>
          </picker>
        </view>

        <!-- 品类 + 寿命（同手动录入） -->
        <view class="field-block">
          <text class="field-label">预设寿命（天）</text>
          <input v-model="form.lifespanStr" class="field-input" type="number" placeholder="730" />
        </view>

      </view>
    </scroll-view>

    <view v-if="!recognizing && !ocrFailed" class="submit-bar">
      <button class="submit-btn" :loading="submitting" @tap="handleSubmit">完成录入</button>
    </view>

    <RitualAnimation ref="ritualRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { cloudApi } from '../../api/cloud'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { uploadAssetImage } from '../../api/storage'
import RitualAnimation from '../../components/ui/RitualAnimation.vue'
import dayjs from 'dayjs'

const assetStore  = useAssetStore()
const authStore   = useAuthStore()
const statusBarH  = ref(0)
const recognizing = ref(true)
const ocrFailed   = ref(false)
const submitting  = ref(false)
const ritualRef   = ref<InstanceType<typeof RitualAnimation> | null>(null)
const filePath    = ref('')
const localImagePath = ref('') // 用户可额外选择或替换的图片

const form = reactive({
  name: '', nameConf: 'low' as 'high' | 'low',
  priceStr: '', priceConf: 'low' as 'high' | 'low',
  purchaseDate: dayjs().format('YYYY-MM-DD'), dateConf: 'low' as 'high' | 'low',
  lifespanStr: '730',
})
const errors = reactive({ name: '', price: '' })

onLoad((options) => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
  filePath.value = decodeURIComponent(options?.filePath ?? '')
  // 封面图默认为空，由用户自行选择，不使用 OCR 照片
  console.log('[ai-confirm] filePath =', filePath.value)
  runOcr()
})

function chooseImage() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) { localImagePath.value = res.tempFilePaths[0] },
  })
}

async function runOcr() {
  recognizing.value = true
  ocrFailed.value = false
  try {
    const result = await cloudApi.aiOcr(filePath.value)
    form.name = result.name.value
    form.nameConf = result.name.level as any
    form.priceStr = result.price.value
    form.priceConf = result.price.level as any
    if (result.purchaseDate.value) form.purchaseDate = result.purchaseDate.value
    form.dateConf = result.purchaseDate.level as any
  } catch (e: any) {
    console.error('[ai-confirm] OCR 失败:', e?.message || e)
    ocrFailed.value = true
  } finally {
    recognizing.value = false
  }
}

async function retryOcr() { await runOcr() }
function switchManual() { uni.redirectTo({ url: '/pages/manual-add/index' }) }
function onDateChange(e: any) { form.purchaseDate = e.detail.value }

function validate(): boolean {
  errors.name = form.name.trim() ? '' : '请填写商品名称'
  const p = parseFloat(form.priceStr)
  errors.price = (!form.priceStr || isNaN(p) || p <= 0) ? '请填写有效金额' : ''
  return !errors.name && !errors.price
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true
  try {
    let imageUrl: string | null = null
    if (localImagePath.value) {
      try {
        uni.showLoading({ title: '上传图片...', mask: true })
        imageUrl = await uploadAssetImage(
          localImagePath.value,
          authStore.userId,
        )
        uni.hideLoading()
      } catch {
        uni.hideLoading()
        uni.showToast({ title: '图片上传失败，将跳过', icon: 'none', duration: 2000 })
      }
    }

    await assetStore.createAsset({
      name: form.name.trim(),
      purchase_price: parseFloat(form.priceStr),
      purchase_date: form.purchaseDate,
      preset_lifespan_days: parseInt(form.lifespanStr) || 730,
      image_url: imageUrl,
      is_shared: false,
      source: 'ai_ocr',
    })
    await ritualRef.value?.trigger()
    uni.navigateBack({ delta: 2 })
  } catch {
    // handled
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.confirm-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
}

.skeleton-block {
  padding: $spacing-lg $spacing-page;
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
  align-items: center;
}

.skeleton-title, .skeleton-row {
  background-color: $color-mist;
  border-radius: $radius-sm;
  height: 32rpx;
  width: 100%;
  animation: shimmer 1.5s infinite;
}
.skeleton-title { height: 40rpx; width: 60%; }
.skeleton-row.short { width: 40%; }

@keyframes shimmer {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.skeleton-hint {
  font-size: $font-small;
  color: $color-text-secondary;
  margin-top: $spacing-md;
}

.fail-block {
  padding: $spacing-xl $spacing-page;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-lg;
}

.fail-text {
  font-size: $font-body;
  color: $color-text-secondary;
}

.fail-btns {
  display: flex;
  gap: $spacing-md;
  width: 100%;
}

.btn-primary, .btn-secondary {
  flex: 1;
  height: 88rpx;
  border-radius: $radius-btn;
  font-size: $font-body;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
}
.btn-primary { background-color: $color-forest; color: $color-mist; border: none; font-weight: 600; }
.btn-secondary { background: none; border: 2rpx solid $color-forest; color: $color-forest; }

.form-scroll { flex: 1; }
.form-body {
  padding: $spacing-md $spacing-page 160rpx;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.page-desc {
  font-size: $font-small;
  color: $color-text-secondary;
}

.img-picker {
  position: relative;
  width: 100%;
  height: 240rpx;
  border-radius: $radius-md;
  overflow: hidden;
  border: 2rpx dashed $color-mist;
  background-color: $color-bg-card;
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
  gap: 20rpx;
}

.img-placeholder-text { font-size: $font-small; color: $color-text-secondary; }

/* CSS 绘制相机图标（与 AssetCard 占位图一致） */
.ph-camera {
  position: relative;
  width: 72rpx;
  height: 54rpx;
  border: 3rpx solid #B8B2A7;
  border-radius: 10rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ph-bump {
  position: absolute;
  top: -11rpx;
  left: 50%;
  margin-left: -14rpx;
  width: 28rpx;
  height: 11rpx;
  background-color: $color-bg-card;
  border: 3rpx solid #B8B2A7;
  border-bottom: none;
  border-radius: 5rpx 5rpx 0 0;
}
.ph-lens-outer {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  border: 3rpx solid #B8B2A7;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ph-lens-inner {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #C5BFB0;
  opacity: 0.6;
}

.img-change-hint {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0,0,0,0.4);
  padding: 12rpx;
  text-align: center;
  font-size: 22rpx;
  color: #fff;
}

.field-block { display: flex; flex-direction: column; gap: $spacing-xs; }
.field-header { display: flex; align-items: center; gap: $spacing-sm; }
.field-label { font-size: $font-small; color: $color-text-secondary; }
.required { color: $color-alert; }

.conf-badge {
  font-size: 20rpx;
  color: #8a6500;
  background-color: $color-warning-bg;
  padding: 4rpx 12rpx;
  border-radius: $radius-full;
}

.field-input {
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;

  &.low-conf { background-color: $color-warning-bg; }
  &.error { border-color: $color-alert; }
}

.field-picker {
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  display: flex;
  align-items: center;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;
  &.low-conf { background-color: $color-warning-bg; }
}

.field-error { font-size: $font-small; color: $color-alert; }

.switch-row { flex-direction: row; align-items: center; justify-content: space-between; }

.submit-bar {
  position: fixed;
  bottom: env(safe-area-inset-bottom);
  left: 0; right: 0;
  padding: $spacing-md $spacing-page;
  background: linear-gradient(to top, $color-bg-base 80%, transparent);
}

.submit-btn {
  width: 100%;
  height: 96rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: $color-mist;
  font-size: 32rpx;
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
