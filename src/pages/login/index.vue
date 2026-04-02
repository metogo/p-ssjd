<template>
  <view class="login-page">

    <!-- Logo 区 -->
    <view class="logo-block">
      <view class="logo-icon">
        <view class="logo-cube">
          <view class="cube-top"></view>
          <view class="cube-front"></view>
          <view class="cube-right"></view>
        </view>
        <view class="logo-tally">
          <view class="tally-bar"></view>
          <view class="tally-bar"></view>
          <view class="tally-bar"></view>
          <view class="tally-bar tally-cross"></view>
        </view>
      </view>
      <text class="logo-name">数数家当</text>
      <text class="logo-sub">数数你的家当，感知每天的花费</text>
    </view>

    <!-- 登录按钮 -->
    <view class="login-block">
      <button
        class="wx-login-btn"
        :loading="authStore.loading"
        :disabled="authStore.loading"
        @tap="handleShowAuth"
      >
        <text class="btn-text">微信一键登录</text>
      </button>
      <text v-if="errorMsg" class="error-msg">{{ errorMsg }}</text>
    </view>

    <!-- 隐私协议勾选 -->
    <view class="privacy-check-row" @tap="privacyChecked = !privacyChecked">
      <view class="check-box" :class="{ 'check-box-active': privacyChecked }">
        <text v-if="privacyChecked" class="check-mark">✓</text>
      </view>
      <text class="check-text">我已阅读并同意</text>
      <text class="check-link" @tap.stop="showPrivacy">《隐私政策》</text>
    </view>

    <!-- ===== 底部授权弹窗（模拟原生） ===== -->
    <view v-if="showAuthSheet" class="auth-mask" @tap="showAuthSheet = false">
      <view class="auth-sheet" @tap.stop>

        <!-- 头部 -->
        <view class="sheet-header">
          <view class="sheet-app-icon">
            <view class="sheet-cube">
              <view class="sc-top"></view>
              <view class="sc-front"></view>
              <view class="sc-right"></view>
            </view>
          </view>
          <text class="sheet-title">数数家当 申请</text>
        </view>

        <text class="sheet-desc">获取你的昵称、头像</text>

        <!-- 头像选择 -->
        <view class="sheet-avatar-row">
          <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
            <image v-if="avatarUrl" class="avatar-img" :src="avatarUrl" mode="aspectFill" />
            <view v-else class="avatar-placeholder">
              <text class="avatar-placeholder-icon">+</text>
            </view>
            <text class="avatar-label">点击选择头像<text class="nickname-required">*</text></text>
          </button>
        </view>

        <!-- 昵称输入 -->
        <view class="sheet-nickname-row">
          <text class="nickname-label">昵称<text class="nickname-required">*</text></text>
          <input
            type="nickname"
            class="nickname-input"
            :value="nicknameValue"
            placeholder="点击填入微信昵称"
            @change="onNicknameChange"
            @blur="onNicknameChange"
          />
        </view>

        <!-- 操作按钮 -->
        <view class="sheet-actions">
          <button class="sheet-btn sheet-btn-cancel" @tap="showAuthSheet = false">
            <text class="btn-cancel-text">拒绝</text>
          </button>
          <button class="sheet-btn sheet-btn-confirm" :loading="authStore.loading" @tap="handleConfirmAuth">
            <text class="btn-confirm-text">允许</text>
          </button>
        </view>
      </view>
    </view>

    <!-- 隐私政策弹窗 -->
    <PrivacyModal v-if="showPrivacyModal" @agree="onPrivacyAgree" @refuse="onPrivacyRefuse" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { useAuthStore } from '../../stores/useAuthStore'
import PrivacyModal from '../../components/ui/PrivacyModal.vue'

const authStore = useAuthStore()
const errorMsg = ref('')
const showPrivacyModal = ref(false)
const showAuthSheet = ref(false)
const avatarUrl = ref('')
const nicknameValue = ref('')
const privacyChecked = ref(false)

function handleShowAuth() {
  if (!privacyChecked.value) {
    uni.showToast({ title: '请先阅读并同意隐私政策', icon: 'none', duration: 2000 })
    return
  }
  errorMsg.value = ''
  showAuthSheet.value = true
}

function onChooseAvatar(e: any) {
  avatarUrl.value = e.detail?.avatarUrl || ''
}

function onNicknameChange(e: any) {
  const val = e.detail?.value ?? ''
  if (val) nicknameValue.value = val
}

async function handleConfirmAuth() {
  errorMsg.value = ''

  if (!avatarUrl.value) {
    uni.showToast({ title: '请先选择头像', icon: 'none', duration: 2000 })
    return
  }

  const name = nicknameValue.value.trim()
  if (!name) {
    uni.showToast({ title: '请先填写昵称', icon: 'none', duration: 2000 })
    return
  }

  try {
    await authStore.loginWithWeChat(name)

    showAuthSheet.value = false
    uni.switchTab({ url: '/pages/index/index', fail: () => uni.reLaunch({ url: '/pages/index/index' }) })
  } catch (e: any) {
    showAuthSheet.value = false
    console.error('[Login] 登录失败:', e)
    const msg = e?.message ?? ''
    if (msg.includes('cancel') || msg.includes('用户取消')) {
      errorMsg.value = '您取消了授权，可随时重新登录'
    } else if (msg.includes('network') || msg.includes('timeout') || msg.includes('TIME_LIMIT')) {
      errorMsg.value = '网络不稳定，请检查网络后重试'
    } else if (msg.includes('openid') || msg.includes('授权信息')) {
      errorMsg.value = '微信授权信息获取失败，请退出小程序后重新打开'
    } else {
      errorMsg.value = '登录失败，请稍后重试'
    }
  }
}

function showPrivacy() {
  showPrivacyModal.value = true
}

function onPrivacyAgree() {
  privacyChecked.value = true
  showPrivacyModal.value = false
}

function onPrivacyRefuse() {
  showPrivacyModal.value = false
}

onShareAppMessage(() => ({
  title: '数数家当 — 拍照识别物品，自动计算日均成本',
  path: '/pages/login/index',
}))

onShareTimeline(() => ({
  title: '数数家当 — AI物品管理 · 日均成本 · 到期提醒',
}))
</script>

<style lang="scss" scoped>
.login-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background-color: $color-bg-base;
  padding: $spacing-page;
}

.logo-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 120rpx;
}

.logo-icon {
  width: 140rpx;
  height: 140rpx;
  border-radius: 32rpx;
  background-color: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: $spacing-md;
  position: relative;
  overflow: hidden;
}

.logo-cube {
  position: relative;
  width: 52rpx;
  height: 52rpx;
  margin-right: 6rpx;
  margin-top: 8rpx;
}
.cube-top {
  position: absolute;
  top: 0; left: 6rpx;
  width: 36rpx; height: 16rpx;
  background-color: rgba(255, 255, 255, 0.95);
  transform: skewX(-30deg);
  border-radius: 2rpx;
}
.cube-front {
  position: absolute;
  top: 14rpx; left: 0;
  width: 30rpx; height: 32rpx;
  background-color: rgba(255, 255, 255, 0.75);
  border-radius: 0 0 0 3rpx;
}
.cube-right {
  position: absolute;
  top: 14rpx; left: 30rpx;
  width: 18rpx; height: 32rpx;
  background-color: rgba(255, 255, 255, 0.55);
  transform: skewY(-20deg);
  border-radius: 0 3rpx 3rpx 0;
}

.logo-tally {
  display: flex;
  gap: 5rpx;
  position: absolute;
  right: 22rpx;
  top: 30rpx;
}
.tally-bar {
  width: 4rpx;
  height: 28rpx;
  background-color: rgba(255, 255, 255, 0.85);
  border-radius: 2rpx;
}
.tally-cross {
  position: absolute;
  width: 36rpx; height: 4rpx;
  top: 12rpx; left: -4rpx;
  transform: rotate(-25deg);
}

.logo-name {
  font-size: 48rpx;
  font-weight: 700;
  color: $color-text-primary;
  margin-bottom: $spacing-xs;
}

.logo-sub {
  font-size: $font-small;
  color: $color-text-secondary;
}

.login-block {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-md;
}

.wx-login-btn {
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

.btn-text { color: $color-mist; }

.error-msg {
  font-size: $font-small;
  color: $color-alert;
  text-align: center;
}

/* ===== 隐私协议勾选行 ===== */
.privacy-check-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-top: 40rpx;
}

.check-box {
  width: 36rpx;
  height: 36rpx;
  border-radius: 8rpx;
  border: 2rpx solid #C0C0C0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.check-box-active {
  background-color: $color-forest;
  border-color: $color-forest;
}

.check-mark {
  font-size: 22rpx;
  color: #FFFFFF;
  font-weight: 700;
}

.check-text {
  font-size: $font-small;
  color: $color-text-secondary;
}

.check-link {
  font-size: $font-small;
  color: $color-forest;
  text-decoration: underline;
}

/* ===== 底部授权弹窗 ===== */
.auth-mask {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.55);
  z-index: 999;
  display: flex;
  align-items: flex-end;
}

.auth-sheet {
  width: 100%;
  background-color: #FFFFFF;
  border-radius: 24rpx 24rpx 0 0;
  padding: 48rpx 40rpx calc(40rpx + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 32rpx;
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.sheet-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.sheet-app-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 16rpx;
  background-color: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.sheet-cube {
  position: relative;
  width: 28rpx; height: 28rpx;
}
.sc-top {
  position: absolute;
  top: 0; left: 3rpx;
  width: 20rpx; height: 8rpx;
  background-color: rgba(255, 255, 255, 0.95);
  transform: skewX(-30deg);
  border-radius: 1rpx;
}
.sc-front {
  position: absolute;
  top: 7rpx; left: 0;
  width: 16rpx; height: 18rpx;
  background-color: rgba(255, 255, 255, 0.75);
}
.sc-right {
  position: absolute;
  top: 7rpx; left: 16rpx;
  width: 10rpx; height: 18rpx;
  background-color: rgba(255, 255, 255, 0.55);
  transform: skewY(-20deg);
}

.sheet-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #1A1A1A;
}

.sheet-desc {
  font-size: 28rpx;
  color: #666666;
}

/* 头像选择行 */
.sheet-avatar-row {
  display: flex;
  justify-content: center;
}

.avatar-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  background: none;
  border: none;
  padding: 0;
  &::after { border: none; }
}

.avatar-img {
  width: 128rpx;
  height: 128rpx;
  border-radius: 50%;
  background-color: #F0F0F0;
}

.avatar-placeholder {
  width: 128rpx;
  height: 128rpx;
  border-radius: 50%;
  background-color: #F0F0F0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-placeholder-icon {
  font-size: 56rpx;
  color: #C0C0C0;
  font-weight: 300;
}

.avatar-label {
  font-size: 22rpx;
  color: #999999;
}

/* 昵称输入行 */
.sheet-nickname-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  border-bottom: 1rpx solid #F0F0F0;
  padding-bottom: 20rpx;
}

.nickname-label {
  font-size: 30rpx;
  color: #1A1A1A;
  font-weight: 500;
  flex-shrink: 0;
}

.nickname-required {
  color: $color-alert;
  margin-left: 4rpx;
}

.nickname-input {
  flex: 1;
  font-size: 30rpx;
  color: #1A1A1A;
  height: 72rpx;
}

/* 底部按钮 */
.sheet-actions {
  display: flex;
  gap: 24rpx;
  margin-top: 8rpx;
}

.sheet-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 16rpx;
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

.sheet-btn-cancel {
  background-color: #F5F5F5;
}

.btn-cancel-text {
  color: #666666;
}

.sheet-btn-confirm {
  background-color: $color-forest;
}

.btn-confirm-text {
  color: #FFFFFF;
}
</style>
