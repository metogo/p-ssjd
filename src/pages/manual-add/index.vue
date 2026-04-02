<template>
  <view class="add-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <scroll-view class="form-scroll" scroll-y>
      <view class="form-body">

        <!-- 商品名称 -->
        <view class="field-block">
          <text class="field-label">商品名称 <text class="required">*</text></text>
          <input
            v-model="form.name"
            class="field-input"
            :class="{ error: errors.name }"
            placeholder="例如：Apple MacBook Pro"
            maxlength="50"
          />
          <text v-if="errors.name" class="field-error">{{ errors.name }}</text>
        </view>

        <!-- 购入金额 -->
        <view class="field-block">
          <text class="field-label">购入金额（元）<text class="required">*</text></text>
          <input
            v-model="form.priceStr"
            class="field-input"
            :class="{ error: errors.price }"
            type="digit"
            placeholder="例如：9999"
          />
          <text v-if="errors.price" class="field-error">{{ errors.price }}</text>
        </view>

        <!-- 购入日期 -->
        <view class="field-block">
          <text class="field-label">购入日期 <text class="required">*</text></text>
          <picker mode="date" :value="form.purchaseDate" @change="onDateChange">
            <view class="field-picker" :class="{ placeholder: !form.purchaseDate }">
              {{ form.purchaseDate || '选择日期' }}
            </view>
          </picker>
        </view>

        <!-- 品类 -->
        <view class="field-block">
          <text class="field-label">品类</text>
          <scroll-view class="category-scroll" scroll-x>
            <view class="category-list">
              <view
                v-for="cat in categoryList"
                :key="cat"
                class="category-chip"
                :class="{ selected: form.category === cat }"
                @tap="selectCategory(cat)"
              >
                {{ cat }}
              </view>
            </view>
          </scroll-view>
        </view>

        <!-- 预设寿命 -->
        <view class="field-block">
          <text class="field-label">预设寿命（天）</text>
          <input
            v-model="form.lifespanStr"
            class="field-input"
            type="number"
            placeholder="例如：1095"
          />
          <text class="field-hint">品类选择后自动填充</text>
        </view>

        <!-- 物品图片 -->
        <view class="field-block">
          <text class="field-label">物品封面图（选填）</text>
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
              <text class="img-placeholder-text">点击添加封面图片</text>
            </view>
            <view v-if="localImagePath" class="img-change-hint">
              <text>点击更换图片</text>
            </view>
          </view>
        </view>

      </view>
    </scroll-view>

    <!-- 提交按钮 -->
    <view class="submit-bar">
      <button
        class="submit-btn"
        :class="{ submitting }"
        :loading="submitting"
        @tap="handleSubmit"
      >
        完成录入
      </button>
    </view>

    <!-- 底部安全区 -->
    <view class="safe-bottom" />

    <!-- 仪式动效 -->
    <RitualAnimation ref="ritualRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { CATEGORY_LIST, getDefaultLifespan } from '../../utils/categories'
import { uploadAssetImage } from '../../api/storage'
import RitualAnimation from '../../components/ui/RitualAnimation.vue'
import dayjs from 'dayjs'

const assetStore = useAssetStore()
const authStore  = useAuthStore()
const statusBarH = ref(0)
const submitting = ref(false)
const ritualRef = ref<InstanceType<typeof RitualAnimation> | null>(null)
const categoryList = CATEGORY_LIST
const localImagePath = ref('')

const form = reactive({
  name: '',
  priceStr: '',
  purchaseDate: dayjs().format('YYYY-MM-DD'),
  category: '',
  lifespanStr: '730',
  isShared: false,
})

const errors = reactive({ name: '', price: '' })

onMounted(() => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
})

function onDateChange(e: any) {
  form.purchaseDate = e.detail.value
}

function selectCategory(cat: string) {
  form.category = form.category === cat ? '' : cat
  if (form.category) {
    form.lifespanStr = String(getDefaultLifespan(form.category))
  }
}

function onShareToggle(_e: any) {}

function validate(): boolean {
  errors.name = form.name.trim() ? '' : '请填写商品名称'
  const price = parseFloat(form.priceStr)
  errors.price = (!form.priceStr || isNaN(price) || price <= 0) ? '请填写有效的购入金额' : ''
  return !errors.name && !errors.price
}

function chooseImage() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) { localImagePath.value = res.tempFilePaths[0] },
  })
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true
  try {
    // 有图片先上传，获取持久化 URL
    let imageUrl: string | null = null
    const uploadPath = localImagePath.value
    if (uploadPath) {
      try {
        uni.showLoading({ title: '上传图片...', mask: true })
        imageUrl = await uploadAssetImage(
          uploadPath,
          authStore.userId,
        )
        uni.hideLoading()
      } catch (e: any) {
        uni.hideLoading()
        uni.showToast({ title: '图片上传失败，将跳过', icon: 'none', duration: 2000 })
      }
    }

    await assetStore.createAsset({
      name: form.name.trim(),
      purchase_price: parseFloat(form.priceStr),
      purchase_date: form.purchaseDate,
      category: form.category || undefined,
      preset_lifespan_days: parseInt(form.lifespanStr) || 730,
      image_url: imageUrl,
      is_shared: false,
      family_id: null,
      source: 'manual',
    })
    await ritualRef.value?.trigger()
    uni.navigateBack()
  } catch {
    // error shown by store/api layer
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.add-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
}

.form-scroll {
  flex: 1;
}

.form-body {
  padding: $spacing-md $spacing-page 160rpx;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.field-label {
  font-size: $font-small;
  color: $color-text-secondary;
  font-weight: 500;
}

.required {
  color: $color-alert;
}

.field-input {
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;
  transition: border-color 0.2s;

  &.error {
    border-color: $color-alert;
  }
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

  &.placeholder {
    color: $color-text-secondary;
  }
}

.field-error {
  font-size: $font-small;
  color: $color-alert;
}

.field-hint {
  font-size: $font-small;
  color: $color-text-secondary;
}

.category-scroll {
  width: 100%;
}

.category-list {
  display: flex;
  gap: $spacing-sm;
  padding-bottom: 4rpx;
}

.category-chip {
  flex-shrink: 0;
  padding: $spacing-xs $spacing-md;
  border-radius: $radius-full;
  border: 2rpx solid $color-mist;
  font-size: $font-small;
  color: $color-text-secondary;
  background-color: $color-bg-card;
  transition: all 0.2s;

  &.selected {
    border-color: $color-forest;
    color: $color-forest;
    background-color: rgba(58, 90, 64, 0.08);
  }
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

.img-placeholder-text {
  font-size: $font-small;
  color: $color-text-secondary;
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

.switch-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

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
  color: $color-mist;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  transition: transform 0.1s;

  &.submitting {
    transform: scale(0.97);
  }

  &::after { border: none; }
}
</style>
