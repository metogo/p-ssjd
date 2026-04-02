<template>
  <view class="paywall-mask" @tap="$emit('close')">
    <view class="paywall-modal" @tap.stop>
      <!-- 顶部装饰光带 -->
      <view class="pw-glow"></view>

      <!-- 图标 -->
      <view class="pw-badge">
        <view class="pw-star">
          <view class="star-center"></view>
          <view class="star-ray r1"></view>
          <view class="star-ray r2"></view>
          <view class="star-ray r3"></view>
          <view class="star-ray r4"></view>
        </view>
      </view>

      <text class="pw-title">{{ info.title }}</text>
      <text class="pw-desc">{{ info.desc }}</text>

      <!-- 权益亮点 -->
      <view class="pw-perks">
        <view class="pw-perk" v-for="(perk, i) in perks" :key="i">
          <view class="pw-perk-dot"></view>
          <text class="pw-perk-text">{{ perk }}</text>
        </view>
      </view>

      <view class="pw-btns">
        <button class="pw-btn pw-btn-lifetime" hover-class="none" @tap="handleBuy('lifetime')">
          <text class="pw-btn-text">终身会员 ¥{{ lifetimePrice }} · 一次买断</text>
          <text class="pw-btn-sub">限时特惠</text>
        </button>
      </view>

      <text class="pw-dismiss" @tap="$emit('close')">以后再说</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMembershipStore, PLAN_PRICES, type PaywallScene } from '../../stores/useMembershipStore'

const props = defineProps<{ scene: PaywallScene }>()
const emit = defineEmits<{ close: []; buy: [plan: 'lifetime'] }>()

const membershipStore = useMembershipStore()
const info = computed(() => membershipStore.getPaywallInfo(props.scene))

const lifetimePrice = computed(() => (PLAN_PRICES.lifetime / 100).toFixed(1))

const perks = computed(() => {
  return ['无限录入物品', 'AI 识别不限次', '到期提醒无上限', '家庭共享空间']
})

function handleBuy(plan: 'lifetime') {
  emit('buy', plan)
}
</script>

<style lang="scss" scoped>
$vip-gold: #C4A46D;
$vip-gold-light: #E8D5A8;

.paywall-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  animation: maskFadeIn 0.2s ease-out;
}

@keyframes maskFadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

.paywall-modal {
  width: 84%;
  max-width: 640rpx;
  background: $color-bg-card;
  border-radius: 36rpx;
  padding: 0 40rpx 44rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: pwSlideUp 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  overflow: hidden;
  position: relative;
}

@keyframes pwSlideUp {
  from { transform: translateY(80rpx) scale(0.95); opacity: 0; }
  to   { transform: translateY(0) scale(1);        opacity: 1; }
}

.pw-glow {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 6rpx;
  background: linear-gradient(90deg, transparent, $vip-gold, $vip-gold-light, $vip-gold, transparent);
}

.pw-badge {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, $vip-gold, $vip-gold-light);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 48rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 32rpx rgba(196, 164, 109, 0.3);
}

.pw-star {
  position: relative;
  width: 36rpx;
  height: 36rpx;
}
.star-center {
  position: absolute;
  top: 50%; left: 50%;
  width: 12rpx; height: 12rpx;
  background: #fff;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}
.star-ray {
  position: absolute;
  top: 50%; left: 50%;
  width: 4rpx; height: 16rpx;
  background: #fff;
  border-radius: 2rpx;
  transform-origin: center center;
}
.r1 { transform: translate(-50%, -50%) rotate(0deg) translateY(-6rpx); }
.r2 { transform: translate(-50%, -50%) rotate(90deg) translateY(-6rpx); }
.r3 { transform: translate(-50%, -50%) rotate(45deg) translateY(-6rpx); }
.r4 { transform: translate(-50%, -50%) rotate(135deg) translateY(-6rpx); }

.pw-title {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
  margin-bottom: 12rpx;
  text-align: center;
}

.pw-desc {
  font-size: 26rpx;
  color: $color-text-secondary;
  text-align: center;
  line-height: 1.6;
  margin-bottom: 28rpx;
  padding: 0 8rpx;
}

.pw-perks {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx 0;
  padding: 20rpx 24rpx;
  border-radius: $radius-card;
  background: rgba(196, 164, 109, 0.06);
  margin-bottom: 32rpx;
}

.pw-perk {
  width: 50%;
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.pw-perk-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: $vip-gold;
  flex-shrink: 0;
}

.pw-perk-text {
  font-size: 23rpx;
  color: $color-text-primary;
  font-weight: 500;
}

.pw-btns {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.pw-btn {
  width: 100%;
  height: 92rpx;
  border-radius: $radius-btn;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  text-align: center;
  position: relative;

  &::after { border: none; }
  &:active { transform: scale(0.98); }
}

.pw-btn-lifetime {
  background: linear-gradient(135deg, $vip-gold, #D4B87A);
  box-shadow: 0 6rpx 24rpx rgba(196, 164, 109, 0.35);
}

.pw-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #fff;
}

.pw-btn-sub {
  position: absolute;
  top: -14rpx;
  right: 20rpx;
  font-size: 18rpx;
  font-weight: 600;
  color: #fff;
  background: $color-forest;
  padding: 4rpx 14rpx;
  border-radius: 16rpx;
  line-height: 1.4;
}

.pw-dismiss {
  margin-top: 28rpx;
  font-size: 24rpx;
  color: $color-text-secondary;
  padding: 8rpx 20rpx;
  opacity: 0.7;
}
</style>
