<template>
  <text
    class="ri-icon"
    :class="'ri-' + name"
    :style="iconStyle"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  name: string
  size?: number
  color?: string
}>(), {
  size: 36,
  color: '',
})

const iconStyle = computed(() => {
  const s: Record<string, string> = {
    fontSize: props.size + 'rpx',
    lineHeight: props.size + 'rpx',
    width: props.size + 'rpx',
    height: props.size + 'rpx',
  }
  if (props.color) s.color = props.color
  return s
})
</script>

<style>
.ri-icon {
  font-family: 'remixicon' !important;
  font-style: normal;
  font-weight: normal;
  font-variant: normal;
  text-transform: none;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
  text-align: center;
  flex-shrink: 0;
}
</style>
