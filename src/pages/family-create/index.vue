<template>
  <view class="create-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <view class="content">
      <text class="page-title">创建家庭空间</text>
      <text class="page-sub">与家人共享资产，记录每件物品的故事</text>

      <view class="form-block">
        <text class="field-label">家庭名称 <text class="required">*</text></text>
        <input
          v-model="familyName"
          class="name-input"
          :class="{ error: nameError }"
          placeholder="例如：我的家庭"
          maxlength="20"
        />
        <text v-if="nameError" class="error-msg">{{ nameError }}</text>
      </view>

      <button class="submit-btn" :loading="loading" @tap="handleCreate">
        创建家庭
      </button>

      <view class="divider"><text class="divider-text">或</text></view>

      <view class="join-block">
        <text class="join-label">已有邀请码？</text>
        <view class="join-row">
          <input
            v-model="inviteCode"
            class="code-input"
            placeholder="输入 8 位邀请码"
            maxlength="8"
          />
          <button class="join-btn" :loading="joining" @tap="handleJoin">加入</button>
        </view>
        <text v-if="joinError" class="error-msg">{{ joinError }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFamilyStore } from '../../stores/useFamilyStore'

const familyStore = useFamilyStore()
const statusBarH = ref(0)
const familyName = ref('')
const inviteCode = ref('')
const nameError = ref('')
const joinError = ref('')
const loading = ref(false)
const joining = ref(false)

onMounted(() => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
})

async function handleCreate() {
  nameError.value = ''
  if (!familyName.value.trim()) {
    nameError.value = '请输入家庭名称'
    return
  }
  loading.value = true
  try {
    await familyStore.createFamily(familyName.value.trim())
    uni.showToast({ title: '家庭已创建', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/family/index' }), 800)
  } catch (e: any) {
    nameError.value = e?.message ?? '创建失败，请重试'
  } finally {
    loading.value = false
  }
}

async function handleJoin() {
  joinError.value = ''
  if (inviteCode.value.length !== 8) {
    joinError.value = '邀请码为 8 位字符'
    return
  }
  joining.value = true
  try {
    await familyStore.joinFamily(inviteCode.value)
    uni.showToast({ title: '已加入家庭', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/family/index' }), 800)
  } catch {
    joinError.value = '邀请码无效或已过期'
  } finally {
    joining.value = false
  }
}
</script>

<style lang="scss" scoped>
.create-page {
  min-height: 100vh;
  background-color: $color-bg-base;
}

.content {
  padding: $spacing-lg $spacing-page;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
  display: block;
}

.page-sub {
  font-size: $font-small;
  color: $color-text-secondary;
  margin-top: -$spacing-sm;
}

.form-block {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.field-label {
  font-size: $font-small;
  color: $color-text-secondary;
}

.required { color: $color-alert; }

.name-input {
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;
  &.error { border-color: $color-alert; }
}

.error-msg {
  font-size: $font-small;
  color: $color-alert;
}

.submit-btn {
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

.divider {
  display: flex;
  align-items: center;
  &::before, &::after {
    content: '';
    flex: 1;
    height: 2rpx;
    background-color: $color-mist;
  }
}

.divider-text {
  padding: 0 $spacing-md;
  font-size: $font-small;
  color: $color-text-secondary;
}

.join-block {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.join-label {
  font-size: $font-small;
  color: $color-text-secondary;
}

.join-row {
  display: flex;
  gap: $spacing-sm;
}

.code-input {
  flex: 1;
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-card;
  letter-spacing: 4rpx;
}

.join-btn {
  height: 88rpx;
  padding: 0 $spacing-lg;
  border-radius: $radius-btn;
  background: none;
  border: 2rpx solid $color-forest;
  color: $color-forest;
  font-size: $font-body;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  &::after { border: none; }
}
</style>
