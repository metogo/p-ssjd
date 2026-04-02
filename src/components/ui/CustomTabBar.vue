<template>
  <view class="tab-wrap">
    <view class="tab-bar">
      <!-- 左：首页 -->
      <view class="tab-item" :class="{ active: current === 0 }" @tap="switchTo(0)">
        <view class="tab-icon-wrap">
          <RiIcon name="dashboard-line" :size="40" :color="current === 0 ? '#3A5A40' : '#B8B8B8'" />
        </view>
        <text class="tab-label">首页</text>
      </view>

      <!-- 中：FAB -->
      <view class="fab-area">
        <view class="fab-btn" @tap="onFabTap">
          <RiIcon name="add-line" :size="40" color="#ffffff" />
        </view>
      </view>

      <!-- 右：我的 -->
      <view class="tab-item" :class="{ active: current === 3 }" @tap="switchTo(3)">
        <view class="tab-icon-wrap">
          <RiIcon name="user-line" :size="40" :color="current === 0 ? '#B8B8B8' : (current === 3 ? '#3A5A40' : '#B8B8B8')" />
        </view>
        <text class="tab-label">我的</text>
      </view>
    </view>
    <view class="safe-bottom"></view>
  </view>
</template>

<script setup lang="ts">
import RiIcon from './RiIcon.vue'

defineProps<{ current: number }>()

const tabMap: Record<number, string> = {
  0: '/pages/index/index',
  3: '/pages/mine/index',
}

function switchTo(index: number) {
  if (tabMap[index]) uni.switchTab({ url: tabMap[index] })
}

function onFabTap() {
  uni.showActionSheet({
    itemList: ['录入资产', '添加到期提醒'],
    success(res) {
      if (res.tapIndex === 0) uni.navigateTo({ url: '/pages/add/index' })
      else if (res.tapIndex === 1) uni.navigateTo({ url: '/pages/add-expiry/index' })
    },
  })
}
</script>

<style lang="scss" scoped>
.tab-wrap {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 999;
}

.tab-bar {
  position: relative;
  display: flex;
  align-items: flex-end;
  height: 108rpx;
  padding: 0 16rpx;
  background-color: $color-bg-card;
  box-shadow: 0 -1rpx 16rpx rgba(44, 44, 44, 0.05);
}

/* ── Tab Item ── */
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100rpx;
  position: relative;
  padding-bottom: 4rpx;
}

.tab-icon-wrap {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 2rpx;
}

.tab-label {
  font-size: 20rpx;
  color: #B0B0B0;
  font-weight: 500;
  letter-spacing: 1rpx;
}

.tab-item.active .tab-label {
  color: $color-forest;
  font-weight: 700;
}

/* ── FAB ── */
.fab-area {
  width: 136rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.fab-btn {
  position: relative;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, $color-sage, $color-forest);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32rpx;
  box-shadow:
    0 4rpx 20rpx rgba(58, 90, 64, 0.3),
    inset 0 2rpx 4rpx rgba(255, 255, 255, 0.15);

  &:active {
    transform: scale(0.92);
    transition: transform 0.12s ease;
  }
}

/* ── 安全区 ── */
.safe-bottom {
  background-color: $color-bg-card;
  height: env(safe-area-inset-bottom);
}
</style>
