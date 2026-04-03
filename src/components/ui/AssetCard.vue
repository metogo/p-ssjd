<template>
  <view class="asset-card" @tap="emit('tap')">
    <view class="card-row">
      <!-- 方形缩略图 -->
      <view class="thumb">
        <image
          v-if="asset.image_url"
          :src="asset.image_url"
          class="thumb-img"
          mode="aspectFill"
        />
        <view v-else-if="emojiIcon" class="thumb-placeholder" :style="{ backgroundColor: (emojiIcon || {}).bg }">
          <text class="thumb-emoji">{{ (emojiIcon || {}).emoji }}</text>
        </view>
        <view v-else class="thumb-placeholder" :style="{ backgroundColor: namePlaceholder.bg }">
          <text class="thumb-char" :style="{ color: namePlaceholder.text }">{{ namePlaceholder.char }}</text>
        </view>
      </view>

      <!-- 右侧信息 -->
      <view class="card-text">
        <view class="text-name-row">
          <text class="text-name">{{ asset.name }}</text>
        </view>
        <view class="text-meta">
          <view class="status-dot" :style="{ backgroundColor: badgeBg }"></view>
          <text class="text-companion">{{ statusLabel }} · {{ subText }}</text>
        </view>
        <text class="text-cpd" :class="{ 'text-expiry': isExpiryOnly }">{{ mainMetric }}</text>
      </view>
    </view>

    <!-- 底部：进度条 + 百分比 -->
    <view class="life-row">
      <view class="progress-track">
        <view class="progress-fill" :style="{ width: progressW, backgroundColor: lifeColor }"></view>
      </view>
      <text class="life-label" :style="{ color: lifeColor }">{{ lifePct }}%</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Asset } from '../../types/database.types'
import type { AssetCPDInfo, AssetExpiryInfo } from '../../types/app'
import { getNamePlaceholder, getNameEmoji } from '../../utils/categories'

const props = defineProps<{
  asset: Asset
  info: AssetCPDInfo
  expiryInfo?: AssetExpiryInfo | null
}>()

const emit = defineEmits<{ tap: [] }>()

const namePlaceholder = computed(() => getNamePlaceholder(props.asset.name ?? ''))
const emojiIcon = computed(() => getNameEmoji(props.asset.name ?? ''))
const isAI = computed(() => props.asset.source === 'ai_ocr' || props.asset.source === 'ai_text')

const hasPriceData = computed(() =>
  props.asset.purchase_price != null && props.asset.purchase_price > 0
)
const isExpiryOnly = computed(() => !hasPriceData.value && !!props.asset.expiry_date)

const mainMetric = computed(() => {
  if (hasPriceData.value) return `¥${props.info.cpd.toFixed(1)}/天`
  if (props.expiryInfo) {
    const d = props.expiryInfo.daysRemaining
    if (d === 0) return '今天到期'
    if (d < 0) return '已过期'
    return `${d}天后到期`
  }
  return ''
})

const subText = computed(() => {
  if (hasPriceData.value) return `${props.info.heldDays}天`
  if (props.expiryInfo) {
    const d = props.expiryInfo.daysRemaining
    if (d === 0) return '今天到期'
    if (d < 0) return `过期${Math.abs(d)}天`
    return `剩余${d}天`
  }
  return ''
})

const rawPct = computed(() => {
  if (isExpiryOnly.value && props.expiryInfo) return Math.min(props.expiryInfo.consumedPercent, 100)
  return Math.min(props.info.consumedPercent, 100)
})
const lifePct = computed(() => Math.round(rawPct.value))
const progressW = computed(() => Math.max(rawPct.value, 2) + '%')

const lifeColor = computed(() => {
  if (isExpiryOnly.value && props.expiryInfo) {
    const u = props.expiryInfo.urgency
    if (u === 'expired') return '#C97C6D'
    if (u === 'danger') return '#D4956A'
    if (u === 'warning') return '#C9B96D'
    return '#78A373'
  }
  const p = rawPct.value
  if (p < 30) return '#78A373'
  if (p < 60) return '#5E9456'
  if (p < 85) return '#3E7B38'
  return '#C97C6D'
})

const statusMap: Record<string, { label: string; bg: string }> = {
  active:   { label: '在用', bg: '#3A5A40' },
  idle:     { label: '闲置', bg: '#7B6B52' },
  sold:     { label: '已售', bg: '#8A8A8A' },
  scrapped: { label: '报废', bg: '#999999' },
}

const badgeBg     = computed(() => statusMap[props.asset.status]?.bg ?? '#3A5A40')
const statusLabel = computed(() => statusMap[props.asset.status]?.label ?? '在用')
</script>

<style lang="scss" scoped>
.asset-card {
  border-radius: $radius-card;
  box-shadow: $shadow-card;
  border: 1rpx solid rgba(255, 255, 255, 0.9);
  padding: 24rpx;
  padding-bottom: 18rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  background-color: #FAFAF8;
  animation: cardIn 0.3s ease both;
  &:active { transform: scale(0.97); transition: transform 0.1s ease; }
}

@keyframes cardIn {
  from { opacity: 0; transform: translateY(12rpx); }
  to   { opacity: 1; transform: translateY(0); }
}

.card-row {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  height: 140rpx;
}

/* ── 方形缩略图，固定尺寸 ── */
.thumb {
  width: 56rpx;
  height: 56rpx;
  border-radius: 12rpx;
  background-color: #F0EDE7;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4rpx;
}

.thumb-img {
  width: 100%;
  height: 100%;
}

.thumb-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.thumb-char {
  font-size: 26rpx;
  font-weight: 700;
  line-height: 1;
}
.thumb-emoji {
  font-size: 36rpx;
  line-height: 1;
}

/* ── 右侧文字区，自然高度 ── */
.card-text {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.text-name-row {
  display: flex;
  align-items: flex-start;
  gap: 6rpx;
  height: 78rpx;
  flex-shrink: 0;
}
.text-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-all;
  line-height: 1.4;
  flex: 1;
  min-width: 0;
}

.text-meta {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.status-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.text-companion {
  font-size: 22rpx;
  color: $color-text-secondary;
  line-height: 1.3;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  letter-spacing: 0.02em;
}

.text-cpd {
  font-size: 28rpx;
  color: $color-forest;
  font-weight: 700;
  font-feature-settings: "tnum";
  letter-spacing: -0.02em;
  &.text-expiry {
    color: #D4956A;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
}

/* ── 底部生命进度 ── */
.life-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  height: 28rpx;
}

.progress-track {
  flex: 1;
  height: 6rpx;
  background-color: #EDEBE6;
  border-radius: 4rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 4rpx;
  transition: width 0.6s ease-out;
}

.life-label {
  font-size: 20rpx;
  font-weight: 700;
  font-feature-settings: "tnum";
  flex-shrink: 0;
  min-width: 48rpx;
  text-align: right;
}
</style>
