<template>
  <view class="membership-card" :class="cardClass" @tap="goMembership">
    <!-- 试用期 -->
    <template v-if="membershipStore.status === 'trial'">
      <view class="mc-row">
        <view class="mc-icon-wrap mc-icon-trial">
          <view class="trial-hourglass">
            <view class="th-cap"></view>
            <view class="th-top"></view>
            <view class="th-bot"></view>
            <view class="th-cap"></view>
          </view>
        </view>
        <view class="mc-info">
          <text class="mc-title">试用体验中</text>
          <text class="mc-sub">还剩 {{ membershipStore.trialDaysLeft }} 天，全部功能免费使用</text>
        </view>
        <text class="mc-arrow">›</text>
      </view>
      <view class="mc-progress-bar">
        <view class="mc-progress-fill" :style="{ width: trialPercent + '%' }"></view>
      </view>
    </template>

    <!-- 免费版 -->
    <template v-else-if="membershipStore.status === 'free'">
      <view class="mc-row">
        <view class="mc-info">
          <text class="mc-quota">资产 {{ assetCount }}/{{ membershipStore.FREE_ASSET_LIMIT }} · 到期 {{ expiryCount }}/{{ membershipStore.FREE_EXPIRY_LIMIT }} · AI {{ membershipStore.aiOcrUsed }}/{{ membershipStore.FREE_AI_OCR_LIMIT }}</text>
        </view>
        <text class="mc-upgrade">升级会员</text>
        <text class="mc-arrow">›</text>
      </view>
    </template>

    <!-- VIP -->
    <template v-else>
      <view class="mc-row">
        <view class="mc-icon-wrap mc-icon-vip">
          <view class="vip-diamond">
            <view class="vd-shape"></view>
          </view>
        </view>
        <view class="mc-info">
          <text class="mc-title mc-title-vip">尊享会员</text>
          <text class="mc-sub">全部功能已解锁</text>
        </view>
        <text class="mc-arrow">›</text>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMembershipStore } from '../../stores/useMembershipStore'
import { useAssetStore } from '../../stores/useAssetStore'

const membershipStore = useMembershipStore()
const assetStore = useAssetStore()

const assetCount = computed(() => assetStore.priceAssets.length)
const expiryCount = computed(() => assetStore.expiryAssets.length)

const trialPercent = computed(() => {
  const left = membershipStore.trialDaysLeft
  return Math.max(0, Math.min(100, (left / 30) * 100))
})

const cardClass = computed(() => ({
  'mc-trial': membershipStore.status === 'trial',
  'mc-free': membershipStore.status === 'free',
  'mc-vip': membershipStore.status === 'vip',
}))

function goMembership() {
  uni.navigateTo({ url: '/pages/membership/index' })
}
</script>

<style lang="scss" scoped>
$vip-gold: #C4A46D;

.membership-card {
  border-radius: $radius-card;
  padding: 32rpx 40rpx;
  background-color: $color-bg-card;
  box-shadow: $card-shadow;
}

.mc-trial {
  background: linear-gradient(135deg, rgba(196, 164, 109, 0.06), rgba(240, 223, 160, 0.1));
  border: 2rpx solid rgba(196, 164, 109, 0.2);
}

.mc-free {
  border: 2rpx solid $color-mist;
}

.mc-vip {
  background: linear-gradient(135deg, rgba(196, 164, 109, 0.1), rgba(196, 164, 109, 0.04));
  border: 2rpx solid rgba(196, 164, 109, 0.35);
}

.mc-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.mc-icon-wrap {
  width: 44rpx;
  height: 44rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.mc-icon-trial {
  background-color: rgba(196, 164, 109, 0.15);
}
.mc-icon-vip {
  background: linear-gradient(135deg, $vip-gold, #D4B87A);
}

/* 试用沙漏 */
.trial-hourglass {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}
.th-cap {
  width: 18rpx;
  height: 3rpx;
  background-color: $vip-gold;
  border-radius: 1rpx;
}
.th-top {
  width: 0; height: 0;
  border-left: 7rpx solid transparent;
  border-right: 7rpx solid transparent;
  border-top: 8rpx solid $vip-gold;
}
.th-bot {
  width: 0; height: 0;
  border-left: 7rpx solid transparent;
  border-right: 7rpx solid transparent;
  border-bottom: 8rpx solid rgba(196,164,109,0.5);
}

/* VIP 钻石 */
.vip-diamond {
  display: flex;
  align-items: center;
  justify-content: center;
}
.vd-shape {
  width: 14rpx;
  height: 14rpx;
  background-color: #fff;
  transform: rotate(45deg);
  border-radius: 2rpx;
}

.mc-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.mc-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.mc-title-vip { color: #A8855A; }

.mc-sub {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.mc-quota {
  font-size: 24rpx;
  color: $color-text-secondary;
  font-weight: 500;
}

.mc-upgrade {
  font-size: 24rpx;
  font-weight: 600;
  color: $vip-gold;
  flex-shrink: 0;
}

.mc-arrow {
  font-size: 36rpx;
  color: $color-text-secondary;
  flex-shrink: 0;
}

.mc-progress-bar {
  margin-top: 16rpx;
  height: 6rpx;
  background: rgba(196, 164, 109, 0.15);
  border-radius: 3rpx;
  overflow: hidden;
}

.mc-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, $vip-gold, #D4B87A);
  border-radius: 3rpx;
  transition: width 0.3s;
}

</style>
