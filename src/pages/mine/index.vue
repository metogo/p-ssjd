<template>
  <view class="mine-page">
    <view :style="{ height: statusBarHeight + 'px' }" />

    <!-- 未登录状态 -->
    <view v-if="!authStore.isLoggedIn" class="guest-mine">
      <view class="guest-avatar-wrap">
        <view class="guest-avatar">
          <text class="guest-avatar-icon">👤</text>
        </view>
        <text class="guest-hint">登录后管理你的账户</text>
      </view>
      <button class="guest-mine-btn" @tap="goLogin">
        <text class="guest-mine-btn-text">去登录</text>
      </button>
    </view>

    <!-- 已登录状态 -->
    <template v-else>
      <!-- 用户信息区 -->
      <view class="user-hero" :class="{ 'user-hero-vip': isVip }">
        <view class="avatar" :class="{ 'avatar-vip': isVip }">
          <view v-if="isVip" class="avatar-ring"></view>
          <text class="avatar-text">{{ displayInitial }}</text>
        </view>
        <view class="user-info">
          <view class="user-name-row">
            <text class="user-name">{{ authStore.displayName }}</text>
            <view v-if="isVip" class="vip-badge">
              <text class="vip-badge-text">VIP</text>
            </view>
          </view>
          <text class="user-sub">{{ isVip ? membershipStore.vipExpireText : '数数家当用户' }}</text>
        </view>
      </view>

      <view class="membership-card-wrap">
        <MembershipCard />
      </view>

      <!-- 统计入口 + 设置列表 -->
      <view class="section">
        <view class="list-item" @tap="goStats">
          <text class="item-label">我的统计</text>
          <view class="item-right">
            <text class="item-value">查看资产数据总览</text>
            <text class="item-arrow">›</text>
          </view>
        </view>
        <view class="list-item" @tap="editName">
          <text class="item-label">显示名称</text>
          <view class="item-right">
            <text class="item-value">{{ authStore.displayName }}</text>
            <text class="item-arrow">›</text>
          </view>
        </view>
        <view class="list-item" @tap="showPrivacyPage">
          <text class="item-label">隐私政策</text>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 退出登录 -->
      <view class="logout-block">
        <view class="logout-btn" @tap="handleLogout">
          <text class="logout-text">退出登录</text>
        </view>
      </view>

      <!-- 底部版本信息 -->
      <view class="footer-info">
        <text class="footer-ver">数数家当 v1.0</text>
        <text class="footer-copy">用心感知每一件物品的价值</text>
      </view>

      <view v-if="editingName" class="edit-modal-mask">
        <view class="edit-modal">
          <text class="edit-title">修改显示名称</text>
          <input
            v-model="nameInput"
            class="edit-input"
            placeholder="请输入显示名称"
            maxlength="20"
          />
          <view class="edit-btns">
            <button class="edit-cancel" @tap="editingName = false">取消</button>
            <button class="edit-confirm" :loading="saving" @tap="saveName">保存</button>
          </view>
        </view>
      </view>

      <PrivacyModal v-if="showPrivacy" @agree="showPrivacy = false" @refuse="showPrivacy = false" />
    </template>

  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '../../stores/useAuthStore'
import { useMembershipStore } from '../../stores/useMembershipStore'
import PrivacyModal from '../../components/ui/PrivacyModal.vue'
import MembershipCard from '../../components/ui/MembershipCard.vue'

const authStore = useAuthStore()
const membershipStore = useMembershipStore()
const statusBarHeight = ref(0)
const editingName = ref(false)
const nameInput = ref('')
const saving = ref(false)
const showPrivacy = ref(false)

const isVip = computed(() => membershipStore.status === 'vip')

const displayInitial = computed(() =>
  (authStore.displayName || '用')[0]
)

onMounted(() => {
  statusBarHeight.value = uni.getWindowInfo().statusBarHeight ?? 0
  if (authStore.isLoggedIn) membershipStore.fetchMembership()
})
onShow(() => {
  if (authStore.isLoggedIn) membershipStore.fetchMembership()
  // #ifdef MP-WEIXIN
  const page = getCurrentPages().pop() as any
  if (page && typeof page.getTabBar === 'function') {
    page.getTabBar()?.setData({ selected: 1 })
  }
  // #endif
})

function goLogin() {
  uni.navigateTo({ url: '/pages/login/index' })
}

function goStats() {
  uni.navigateTo({ url: '../stats/index' })
}

function editName() {
  nameInput.value = authStore.displayName
  editingName.value = true
}

async function saveName() {
  const trimmed = nameInput.value.trim()
  if (!trimmed) {
    uni.showToast({ title: '名称不能为空', icon: 'none' })
    return
  }
  saving.value = true
  try {
    await authStore.updateDisplayName(trimmed)
    editingName.value = false
    uni.showToast({ title: '已更新', icon: 'success' })
  } catch {
    uni.showToast({ title: '更新失败，请重试', icon: 'none' })
  } finally {
    saving.value = false
  }
}

function showPrivacyPage() {
  showPrivacy.value = true
}

async function handleLogout() {
  const res = await new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '退出登录',
      content: '确认退出登录？',
      confirmText: '退出',
      confirmColor: '#C97C6D',
      success: (r) => resolve(r.confirm),
    })
  })
  if (!res) return
  await authStore.logout()
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style lang="scss" scoped>
.mine-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ── 未登录状态 ── */
.guest-mine {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx $spacing-page 40rpx;
  gap: 48rpx;
}

.guest-avatar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.guest-avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background-color: #EDEBE6;
  display: flex;
  align-items: center;
  justify-content: center;
}

.guest-avatar-icon {
  font-size: 56rpx;
}

.guest-hint {
  font-size: $font-body;
  color: $color-text-secondary;
}

.guest-mine-btn {
  width: 400rpx;
  height: 88rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
}

.guest-mine-btn-text {
  color: $color-mist;
  font-size: 32rpx;
  font-weight: 600;
}

/* ── 已登录状态 ── */
.user-hero {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-xl $spacing-page $spacing-lg;
  position: relative;
}

.user-hero-vip {
  padding-bottom: $spacing-xl;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, $color-sage, $color-forest);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4rpx 16rpx rgba(58, 90, 64, 0.2);
  position: relative;

  &.avatar-vip {
    background: linear-gradient(145deg, #C4A46D, #A8855A);
    box-shadow: 0 4rpx 20rpx rgba(196, 164, 109, 0.25);
  }
}

.avatar-ring {
  position: absolute;
  inset: -5rpx;
  border-radius: 50%;
  border: 2rpx solid rgba(196, 164, 109, 0.4);
}

.avatar-text {
  font-size: 40rpx;
  font-weight: 700;
  color: #fff;
}

.user-name-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-bottom: 4rpx;
}

.user-name {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-text-primary;
}

.vip-badge {
  display: flex;
  align-items: center;
  gap: 4rpx;
  background-color: rgba(196, 164, 109, 0.12);
  border: 1rpx solid rgba(196, 164, 109, 0.3);
  border-radius: 8rpx;
  padding: 2rpx 10rpx;
}

.vip-badge-text {
  font-size: 18rpx;
  font-weight: 700;
  color: #A8855A;
  letter-spacing: 1rpx;
}

.user-sub {
  font-size: $font-small;
  color: $color-text-secondary;

  .user-hero-vip & {
    color: #A8855A;
  }
}

/* ── 会员卡包裹 ── */
.membership-card-wrap {
  margin: 0 $spacing-page $spacing-sm;
}

/* ── 设置列表 ── */
.section {
  margin: $spacing-md $spacing-page $spacing-md;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(44, 44, 44, 0.04);
}

.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $spacing-md $spacing-page;
  border-bottom: 1rpx solid rgba(218, 215, 205, 0.6);

  &:last-child { border-bottom: none; }
  &:active { background-color: rgba(58, 90, 64, 0.03); }
}

.item-label {
  font-size: $font-body;
  color: $color-text-primary;
}

.item-right {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
}

.item-value {
  font-size: $font-body;
  color: $color-text-secondary;
}

.item-arrow {
  font-size: 36rpx;
  color: $color-text-secondary;
  line-height: 1;
  margin-top: -2rpx;
}

/* ── 退出登录 ── */
.logout-block {
  padding: 0 $spacing-page;
  margin-top: $spacing-sm;
}

.footer-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 64rpx $spacing-page calc(180rpx + env(safe-area-inset-bottom));
  margin-top: auto;
}

.footer-ver {
  font-size: 22rpx;
  color: rgba(138, 138, 138, 0.5);
  font-weight: 500;
}

.footer-copy {
  font-size: 20rpx;
  color: rgba(138, 138, 138, 0.35);
}

.logout-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: $radius-card;
  background-color: rgba(201, 124, 109, 0.08);

  &:active { background-color: rgba(201, 124, 109, 0.14); }
}

.logout-text {
  font-size: $font-body;
  color: $color-alert;
  font-weight: 500;
}

.edit-modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  padding: $spacing-page;
}

.edit-modal {
  width: 100%;
  background: $color-bg-card;
  border-radius: $radius-card;
  padding: $spacing-lg;
}

.edit-title {
  font-size: 32rpx;
  font-weight: 600;
  color: $color-text-primary;
  display: block;
  margin-bottom: $spacing-md;
}

.edit-input {
  width: 100%;
  height: 88rpx;
  border: 2rpx solid $color-mist;
  border-radius: $radius-md;
  padding: 0 $spacing-md;
  font-size: $font-body;
  color: $color-text-primary;
  background-color: $color-bg-base;
  margin-bottom: $spacing-md;
  box-sizing: border-box;
}

.edit-btns {
  display: flex;
  gap: $spacing-md;
}

.edit-cancel {
  flex: 1;
  height: 80rpx;
  padding: 0;
  margin: 0;
  border-radius: $radius-btn;
  background: none;
  border: 2rpx solid $color-mist;
  color: $color-text-secondary;
  font-size: $font-body;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}

.edit-confirm {
  flex: 2;
  height: 80rpx;
  padding: 0;
  margin: 0;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: $color-mist;
  font-size: $font-body;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}
</style>
