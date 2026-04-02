<template>
  <view class="wave-container" :class="{ 'is-overlay': mode === 'overlay' }" :style="containerStyle">
    <!-- 波浪层（纯 CSS 动画，无 canvas，微信兼容） -->
    <view
      class="wave-fill"
      :style="fillStyle"
    >
      <view class="wave wave-1" />
      <view class="wave wave-2" />
    </view>

    <!-- 内容插槽 -->
    <view class="wave-content">
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  /** 当前进度 0-100 */
  percent: number
  /** square 模式容器宽度（rpx 数字） */
  size?: number
  /** 主色（十六进制） */
  color?: string
  /** 圆角（仅 square 模式） */
  radius?: string
  /**
   * overlay：绝对定位铺满父容器，父容器需 position:relative
   * square：固定正方形尺寸（默认）
   */
  mode?: 'square' | 'overlay'
}>(), {
  size: 340,
  color: '#3A5A40',
  radius: '24rpx',
  mode: 'square',
})

const safePercent = computed(() => Math.min(100, Math.max(0, props.percent)))

const containerStyle = computed((): string => {
  if (props.mode === 'overlay') {
    return 'position:absolute;inset:0;overflow:hidden;'
  }
  return [
    `width:${props.size}rpx`,
    `height:${props.size}rpx`,
    `border-radius:${props.radius}`,
    'overflow:hidden',
    'position:relative',
  ].join(';')
})

const fillStyle = computed((): string => {
  const height = safePercent.value
  return [
    'position:absolute',
    'bottom:0',
    'left:0',
    'right:0',
    `height:${height}%`,
    'transition:height 0.6s ease-out',
  ].join(';')
})
</script>

<style lang="scss" scoped>
.wave-container {
  background-color: $color-mist;

  &.is-overlay {
    background-color: transparent;
  }
}

.wave-fill {
  overflow: hidden;
}

.wave {
  position: absolute;
  width: 200%;
  height: 40rpx;
  top: -20rpx;
  left: -50%;
  border-radius: 40%;
  background-color: v-bind('props.color');
  opacity: 0.7;
}

.wave-2 {
  opacity: 0.5;
  animation: wave-flow 3s linear infinite reverse;
}

.wave-1 {
  animation: wave-flow 2s linear infinite;
}

.wave-fill::after {
  content: '';
  display: block;
  width: 100%;
  height: 100%;
  background-color: v-bind('props.color');
  margin-top: 16rpx;
}

.wave-content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

@keyframes wave-flow {
  0%   { transform: translateX(0); }
  100% { transform: translateX(50%); }
}
</style>
