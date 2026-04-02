<template>
  <view class="ritual-overlay" :class="{ visible, active: animating }">
    <!-- 流光扩散圆 -->
    <view class="ripple ripple-1" />
    <view class="ripple ripple-2" />
    <view class="ripple ripple-3" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const animating = ref(false)

/** 触发仪式动效（0.8s 不可中断）*/
async function trigger(): Promise<void> {
  return new Promise((resolve) => {
    visible.value = true
    // 下一帧触发动画
    setTimeout(() => {
      animating.value = true
      setTimeout(() => {
        animating.value = false
        visible.value = false
        resolve()
      }, 800)
    }, 16)
  })
}

defineExpose({ trigger })
</script>

<style lang="scss" scoped>
.ritual-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  visibility: hidden;

  &.visible { visibility: visible; }
}

.ripple {
  position: absolute;
  border-radius: $radius-full;
  background-color: $color-moss;
  opacity: 0;
  transform: scale(0);
  transition: none;
}

.ripple-1 { width: 200rpx; height: 200rpx; }
.ripple-2 { width: 400rpx; height: 400rpx; }
.ripple-3 { width: 700rpx; height: 700rpx; }

.active .ripple {
  animation: ripple-out 0.8s ease-out forwards;
}

.active .ripple-1 { animation-delay: 0ms; }
.active .ripple-2 { animation-delay: 100ms; }
.active .ripple-3 { animation-delay: 200ms; }

@keyframes ripple-out {
  0%   { opacity: 0.6; transform: scale(0); }
  100% { opacity: 0; transform: scale(1); }
}
</style>
