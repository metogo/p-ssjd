<template>
  <view class="modal-mask">
    <view class="modal-box">
      <text class="modal-title">用户隐私政策</text>
      <scroll-view class="modal-content" scroll-y>
        <text class="policy-text">
          数数家当（以下简称"本应用"）非常重视您的个人信息保护。

          【信息收集】
          本应用仅收集您的微信 OpenID 用于账号标识，不收集您的真实姓名、手机号码或位置信息。您录入的资产信息仅用于本应用功能的正常运作。

          【信息使用】
          您的数据存储于 Supabase 云数据库，采用行级安全策略（RLS）保障数据隔离，仅您本人及您邀请的家庭成员可访问相应数据。

          【第三方 AI 服务】
          使用 AI 识别功能时，您上传的图片将发送至豆包（火山引擎）API 进行识别，识别完成后图片立即销毁，不作持久化存储。

          【数据删除】
          您可随时删除账户及所有相关数据。

          本应用遵守《中华人民共和国个人信息保护法》（PIPL）的相关规定。
        </text>
      </scroll-view>
      <view class="modal-btns">
        <button class="btn-refuse" @tap="$emit('refuse')">拒绝</button>
        <button class="btn-agree" @tap="$emit('agree')">同意并继续</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
defineEmits<{ agree: []; refuse: [] }>()
</script>

<style lang="scss" scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 99999;
}

.modal-box {
  width: 100%;
  background: $color-bg-card;
  border-radius: $radius-card $radius-card 0 0;
  padding: $spacing-lg $spacing-page;
  padding-bottom: calc(#{$spacing-lg} + env(safe-area-inset-bottom));
}

.modal-title {
  font-size: 32rpx;
  font-weight: 700;
  color: $color-text-primary;
  display: block;
  margin-bottom: $spacing-md;
}

.modal-content {
  max-height: 500rpx;
  margin-bottom: $spacing-lg;
}

.policy-text {
  font-size: $font-small;
  color: $color-text-secondary;
  line-height: 1.8;
  white-space: pre-wrap;
}

.modal-btns {
  display: flex;
  gap: $spacing-md;
}

.btn-refuse {
  flex: 1;
  height: 88rpx;
  padding: 0;
  margin: 0;
  border-radius: $radius-btn;
  background: none;
  border: 2rpx solid $color-text-secondary;
  color: $color-text-secondary;
  font-size: $font-body;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  &::after { border: none; }
}

.btn-agree {
  flex: 2;
  height: 88rpx;
  padding: 0;
  margin: 0;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: $color-mist;
  font-size: $font-body;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  text-align: center;
  &::after { border: none; }
}
</style>
