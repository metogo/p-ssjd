<template>
  <!-- 试用即将到期 -->
  <view v-if="showTrial" class="trial-banner trial-banner--warn" @tap="goMembership">
    <view class="tb-left">
      <view class="tb-icon-wrap tb-icon-trial">
        <view class="tb-hourglass">
          <view class="tb-hg-cap"></view>
          <view class="tb-hg-body"></view>
          <view class="tb-hg-cap"></view>
        </view>
      </view>
      <view class="tb-copy">
        <text class="tb-title">试用还剩 {{ membershipStore.trialDaysLeft }} 天</text>
        <text class="tb-sub">开通 VIP 继续享受全部功能</text>
      </view>
    </view>
    <text class="tb-link">查看方案 ›</text>
  </view>

  <!-- 免费用户接近上限 -->
  <view v-else-if="showFreeNudge" class="trial-banner trial-banner--nudge" @tap="goMembership">
    <view class="tb-left">
      <view class="tb-icon-wrap tb-icon-nudge">
        <view class="tb-gift">
          <view class="tb-gift-ribbon"></view>
          <view class="tb-gift-body"></view>
        </view>
      </view>
      <view class="tb-copy">
        <text class="tb-title">{{ nudgeText }}</text>
        <text class="tb-sub">升级 VIP 无限制使用</text>
      </view>
    </view>
    <text class="tb-link">了解 ›</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMembershipStore } from '../../stores/useMembershipStore'
import { useAssetStore } from '../../stores/useAssetStore'

const membershipStore = useMembershipStore()
const assetStore = useAssetStore()

const showTrial = computed(() => {
  return membershipStore.status === 'trial' && membershipStore.trialDaysLeft <= 7 && membershipStore.trialDaysLeft > 0
})

const assetRemaining = computed(() => membershipStore.FREE_ASSET_LIMIT - assetStore.priceAssets.length)
const expiryRemaining = computed(() => membershipStore.FREE_EXPIRY_LIMIT - assetStore.expiryAssets.length)

const showFreeNudge = computed(() => {
  if (membershipStore.status !== 'free') return false
  return assetRemaining.value <= 2 || expiryRemaining.value <= 2
})

const nudgeText = computed(() => {
  if (assetRemaining.value <= 0 && expiryRemaining.value <= 0) return '已达免费上限'
  if (assetRemaining.value <= 0) return '资产已达上限，到期还可追踪 ' + expiryRemaining.value + ' 件'
  if (expiryRemaining.value <= 0) return '到期已达上限，资产还可录入 ' + assetRemaining.value + ' 件'
  return `资产还可录入 ${assetRemaining.value} 件，到期还可追踪 ${expiryRemaining.value} 件`
})

function goMembership() {
  uni.navigateTo({ url: '/pages/membership/index' })
}
</script>

<style lang="scss" scoped>
$vip-gold: #C4A46D;

.trial-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 24rpx;
  border-radius: $radius-card;
  margin-bottom: 8rpx;

  &:active { opacity: 0.85; }
}

.trial-banner--warn {
  background: linear-gradient(135deg, rgba(240, 223, 160, 0.15), rgba(196, 164, 109, 0.1));
  border: 2rpx solid rgba(196, 164, 109, 0.2);
}

.trial-banner--nudge {
  background: rgba(58, 90, 64, 0.05);
  border: 2rpx solid rgba(58, 90, 64, 0.1);
}

.tb-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
  flex: 1;
  min-width: 0;
}

.tb-icon-wrap {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tb-icon-trial {
  background: rgba(196, 164, 109, 0.15);
}

.tb-icon-nudge {
  background: rgba(58, 90, 64, 0.1);
}

.tb-hourglass {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rpx;
}
.tb-hg-cap {
  width: 16rpx;
  height: 3rpx;
  background: $vip-gold;
  border-radius: 1rpx;
}
.tb-hg-body {
  width: 8rpx;
  height: 12rpx;
  border: 2rpx solid $vip-gold;
  border-radius: 4rpx;
}

.tb-gift {
  position: relative;
  width: 20rpx;
  height: 18rpx;
}
.tb-gift-ribbon {
  position: absolute;
  top: 0; left: 50%;
  width: 4rpx; height: 100%;
  background: $color-forest;
  transform: translateX(-50%);
}
.tb-gift-body {
  position: absolute;
  bottom: 0; left: 0;
  width: 100%; height: 12rpx;
  background: $color-forest;
  border-radius: 2rpx;
  opacity: 0.7;
}

.tb-copy {
  display: flex;
  flex-direction: column;
  gap: 2rpx;
  min-width: 0;
}

.tb-title {
  font-size: 24rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.tb-sub {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.tb-link {
  font-size: 24rpx;
  color: $vip-gold;
  font-weight: 600;
  flex-shrink: 0;
  margin-left: 12rpx;
}

.trial-banner--nudge .tb-link {
  color: $color-forest;
}
</style>
