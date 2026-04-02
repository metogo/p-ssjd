<template>
  <view class="maintenance-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <view class="form-body">
      <!-- 选择资产 -->
      <view class="field-block">
        <text class="field-label">关联资产 <text class="required">*</text></text>
        <picker
          :value="assetIndex"
          :range="assetNames"
          @change="onAssetChange"
        >
          <view class="field-picker" :class="{ placeholder: assetIndex < 0 }">
            {{ assetIndex >= 0 ? sharedAssetNames[assetIndex] : '选择资产' }}
          </view>
        </picker>
        <text v-if="errors.asset" class="field-error">{{ errors.asset }}</text>
      </view>

      <!-- 维护日期 -->
      <view class="field-block">
        <text class="field-label">维护日期 <text class="required">*</text></text>
        <picker mode="date" :value="form.recordDate" @change="(e:any) => form.recordDate = e.detail.value">
          <view class="field-picker">{{ form.recordDate }}</view>
        </picker>
      </view>

      <!-- 维护描述 -->
      <view class="field-block">
        <text class="field-label">维护内容 <text class="required">*</text></text>
        <textarea
          v-model="form.description"
          class="desc-textarea"
          :class="{ error: errors.desc }"
          placeholder="描述维护内容，例如：换了新电池，容量恢复正常"
          maxlength="200"
          auto-height
        />
        <text v-if="errors.desc" class="field-error">{{ errors.desc }}</text>
        <text class="char-count">{{ form.description.length }}/200</text>
      </view>
    </view>

    <view class="submit-bar">
      <button class="submit-btn" :loading="saving" @tap="handleSave">保存记录</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useFamilyStore } from '../../stores/useFamilyStore'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { maintenanceApi } from '../../api/maintenance'
import dayjs from 'dayjs'

const familyStore = useFamilyStore()
const assetStore = useAssetStore()
const authStore = useAuthStore()
const statusBarH = ref(0)
const saving = ref(false)
const assetIndex = ref(-1)
const presetAssetId = ref('')

const form = reactive({
  recordDate: dayjs().format('YYYY-MM-DD'),
  description: '',
})

const errors = reactive({ asset: '', desc: '' })

// 支持直接录入个人资产（不限共享），合并共享+个人
const allAssets = computed(() => {
  const shared = familyStore.sharedAssets
  const personal = assetStore.priceAssets.filter(
    a => !shared.find(s => s.id === a.id)
  )
  return [...shared, ...personal]
})

const assetNames = computed(() => allAssets.value.map(a => a.name))

onMounted(() => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
})

onLoad((options) => {
  const id = options?.assetId ? decodeURIComponent(options.assetId) : ''
  if (id) {
    presetAssetId.value = id
    const idx = allAssets.value.findIndex(a => a.id === id)
    if (idx >= 0) assetIndex.value = idx
  }
  if (allAssets.value.length === 0) {
    uni.showToast({ title: '请先添加资产', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 1500)
  }
})

function onAssetChange(e: any) {
  assetIndex.value = parseInt(e.detail.value)
  errors.asset = ''
}

function validate(): boolean {
  errors.asset = assetIndex.value < 0 ? '请选择关联资产' : ''
  errors.desc = form.description.trim() ? '' : '请填写维护内容'
  return !errors.asset && !errors.desc
}

async function handleSave() {
  if (!validate()) return
  const asset = allAssets.value[assetIndex.value]
  if (!asset) return
  saving.value = true
  try {
    await maintenanceApi.create({
      asset_id: asset.id,
      user_id: authStore.userId!,
      description: form.description.trim(),
      record_date: form.recordDate,
    })
    uni.showToast({ title: '记录已保存', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 800)
  } catch {
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.maintenance-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
}

.form-body {
  padding: $spacing-md $spacing-page 160rpx;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.field-block { display: flex; flex-direction: column; gap: $spacing-xs; }
.field-label { font-size: $font-small; color: $color-text-secondary; }
.required { color: $color-alert; }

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
  &.placeholder { color: $color-text-secondary; }
}

.desc-textarea {
  min-height: 160rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: $spacing-sm $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;
  &.error { border-color: $color-alert; }
}

.field-error { font-size: $font-small; color: $color-alert; }

.char-count {
  font-size: 22rpx;
  color: $color-text-secondary;
  text-align: right;
}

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
