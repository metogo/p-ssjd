<template>
  <view class="paywall-mask" @tap="$emit('close')">
    <view class="paywall-modal" @tap.stop>
      <view class="pw-top-line"></view>

      <!-- 图标 -->
      <view class="pw-icon">
        <text class="pw-icon-sym">✦</text>
      </view>

      <!-- 标题 + 副标题 -->
      <text class="pw-title">{{ info.title }}</text>
      <text class="pw-sub">终身会员 · 一次买断永久用</text>

      <!-- 价格 -->
      <view class="pw-price">
        <text class="pw-cur">¥</text>
        <text class="pw-num">{{ priceInt }}</text>
        <text class="pw-dec">.{{ priceDec }}</text>
      </view>
      <text class="pw-price-note">一次付款，不自动续费</text>

      <!-- 功能小标签 -->
      <view class="pw-tags">
        <view class="pw-tag" v-for="t in tags" :key="t">
          <text class="pw-tag-text">{{ t }}</text>
        </view>
      </view>

      <!-- CTA -->
      <button
        class="pw-cta"
        :class="{ 'pw-cta--success': paySuccess }"
        hover-class="none"
        :disabled="buying"
        @tap="handleBuy"
      >
        <text v-if="paySuccess" class="pw-cta-text">已解锁 ✓</text>
        <text v-else-if="buying" class="pw-cta-text">支付中...</text>
        <text v-else class="pw-cta-text">立即解锁</text>
        <view v-if="!buying && !paySuccess" class="pw-shimmer"></view>
      </button>

      <text v-if="!buying" class="pw-skip" @tap="$emit('close')">以后再说</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMembershipStore, PLAN_PRICES, type PaywallScene } from '../../stores/useMembershipStore'
import { usePayment } from '../../composables/usePayment'

const props = defineProps<{ scene: PaywallScene }>()
const emit = defineEmits<{ close: [] }>()

const membershipStore = useMembershipStore()
const info = computed(() => membershipStore.getPaywallInfo(props.scene))

// 两位小数与微信支付弹窗保持一致，避免显示金额≠实付金额。
const lifetimePrice = computed(() => (PLAN_PRICES.lifetime / 100).toFixed(2))
const priceInt = computed(() => lifetimePrice.value.split('.')[0])
const priceDec = computed(() => lifetimePrice.value.split('.')[1])

const tags = ['无限录入物品', 'AI 识别不限次', '到期提醒无上限', '物品封面图', '维护保养记录']

const { buying, startPayment } = usePayment()
const paySuccess = ref(false)

async function handleBuy() {
  const ok = await startPayment('lifetime')
  if (ok) {
    paySuccess.value = true
    setTimeout(() => emit('close'), 1500)
  }
}
</script>

<style lang="scss" scoped>
$gold:   #C4943A;
$gold-l: #E8C87A;

.paywall-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  animation: maskIn 0.18s ease-out;
}

@keyframes maskIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

.paywall-modal {
  width: 82%;
  max-width: 620rpx;
  background: #FAFAF8;
  border-radius: 32rpx;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 40rpx 40rpx;
  animation: modalIn 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes modalIn {
  from { transform: translateY(50rpx) scale(0.96); opacity: 0; }
  to   { transform: none; opacity: 1; }
}

/* 顶部金色细线 */
.pw-top-line {
  width: 100%;
  height: 4rpx;
  background: linear-gradient(90deg, transparent, $gold, $gold-l, $gold, transparent);
  margin-bottom: 36rpx;
  margin-left: -80rpx;
  margin-right: -80rpx;
  width: calc(100% + 80rpx);
}

/* 图标 */
.pw-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, $gold, $gold-l);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6rpx 28rpx rgba(196, 148, 58, 0.4);
  margin-bottom: 20rpx;
}

.pw-icon-sym {
  font-size: 30rpx;
  color: #fff;
  font-weight: 800;
}

/* 标题 */
.pw-title {
  font-size: 38rpx;
  font-weight: 800;
  color: #1C1408;
  text-align: center;
  margin-bottom: 8rpx;
}

.pw-sub {
  font-size: 23rpx;
  color: #AAA;
  text-align: center;
  margin-bottom: 28rpx;
}

/* 价格 */
.pw-price {
  display: flex;
  align-items: flex-end;
  margin-bottom: 6rpx;
}

.pw-cur {
  font-size: 28rpx;
  font-weight: 700;
  color: $gold;
  margin-bottom: 10rpx;
  margin-right: 2rpx;
}

.pw-num {
  font-size: 88rpx;
  font-weight: 900;
  color: $gold;
  line-height: 1;
  font-feature-settings: "tnum";
  letter-spacing: -0.04em;
}

.pw-dec {
  font-size: 44rpx;
  font-weight: 700;
  color: $gold;
  margin-bottom: 8rpx;
  letter-spacing: -0.02em;
}

.pw-price-note {
  font-size: 22rpx;
  color: #BBB;
  margin-bottom: 28rpx;
}

/* 功能徽章 */
.pw-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  justify-content: center;
  margin-bottom: 32rpx;
}

.pw-tag {
  background: rgba(196, 148, 58, 0.09);
  border: 1rpx solid rgba(196, 148, 58, 0.22);
  border-radius: 20rpx;
  padding: 7rpx 18rpx;
}

.pw-tag-text {
  font-size: 22rpx;
  color: #8A6614;
  font-weight: 500;
}

/* CTA */
.pw-cta {
  width: 100%;
  height: 92rpx;
  border-radius: 46rpx;
  border: none;
  background: linear-gradient(135deg, $gold, #D4A840);
  box-shadow: 0 8rpx 28rpx rgba(196, 148, 58, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  margin-bottom: 20rpx;
  padding: 0;

  &::after { border: none; }
  &:active { transform: scale(0.98); }
}

.pw-cta--success {
  background: linear-gradient(135deg, #4CAF50, #66BB6A) !important;
  box-shadow: 0 8rpx 28rpx rgba(76, 175, 80, 0.35) !important;
}

.pw-cta-text {
  font-size: 32rpx;
  font-weight: 800;
  color: #fff;
  letter-spacing: 0.04em;
  position: relative;
  z-index: 1;
}

.pw-shimmer {
  position: absolute;
  top: 0; left: 0;
  width: 40%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
  animation: shimmerSlide 3s ease-in-out infinite;
  pointer-events: none;
}

@keyframes shimmerSlide {
  0%   { transform: translateX(-200%); }
  40%  { transform: translateX(350%); }
  100% { transform: translateX(350%); }
}

.pw-skip {
  font-size: 25rpx;
  color: #CCC;
  padding: 4rpx 20rpx;
}
</style>
