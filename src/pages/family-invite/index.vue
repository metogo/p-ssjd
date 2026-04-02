<template>
  <view class="invite-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <view class="content">
      <text class="page-title">邀请家人</text>

      <view class="code-card">
        <text class="code-label">家庭邀请码</text>
        <text class="invite-code">{{ familyStore.currentFamily?.invite_code ?? '------' }}</text>
        <text class="code-hint">邀请码有效期永久，分享给家人后他们可在"家庭"页面输入加入</text>
      </view>

      <button class="copy-btn" @tap="copyCode">复制邀请码</button>
      <button class="share-btn" @tap="shareToWx">分享给微信好友</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFamilyStore } from '../../stores/useFamilyStore'

const familyStore = useFamilyStore()
const statusBarH = ref(0)

onMounted(() => {
  statusBarH.value = uni.getWindowInfo().statusBarHeight ?? 0
})

function copyCode() {
  const code = familyStore.currentFamily?.invite_code
  if (!code) return
  uni.setClipboardData({ data: code, success: () => uni.showToast({ title: '已复制', icon: 'success' }) })
}

function shareToWx() {
  // 触发小程序原生分享（需配合 onShareAppMessage 生命周期返回分享内容）
  uni.showShareMenu({ withShareTicket: false })
}
</script>

<style lang="scss" scoped>
.invite-page {
  min-height: 100vh;
  background-color: $color-bg-base;
}

.content {
  padding: $spacing-lg $spacing-page;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
  align-items: center;
}

.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
  display: block;
  align-self: flex-start;
}

.code-card {
  width: 100%;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  padding: $spacing-xl;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-md;
  box-shadow: $card-shadow;
}

.code-label {
  font-size: $font-small;
  color: $color-text-secondary;
}

.invite-code {
  font-size: 64rpx;
  font-weight: 800;
  color: $color-forest;
  letter-spacing: 12rpx;
  font-family: monospace;
}

.code-hint {
  font-size: $font-small;
  color: $color-text-secondary;
  text-align: center;
  line-height: 1.6;
}

.copy-btn, .share-btn {
  width: 100%;
  height: 88rpx;
  border-radius: $radius-btn;
  font-size: $font-body;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
}

.copy-btn {
  background-color: $color-forest;
  color: $color-mist;
  border: none;
}

.share-btn {
  background: none;
  border: 2rpx solid $color-forest;
  color: $color-forest;
}
</style>
