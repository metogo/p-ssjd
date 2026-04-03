<template>
  <view class="expiry-add-page">

    <!-- ── 录入方式 Tab ── -->
    <view class="entry-tabs">
      <view class="entry-tab" :class="{ active: entryMode === 'ocr' }" @tap="switchMode('ocr')">
        <text class="tab-main">拍照识别</text>
        <text class="tab-sub">识别保质期信息</text>
        <view class="tab-time">
          <view class="tab-time-dot tab-time-dot-slow"></view>
          <text class="tab-time-text">约 5-15s</text>
        </view>
      </view>
      <view class="entry-tab" :class="{ active: entryMode === 'text' }" @tap="switchMode('text')">
        <text class="tab-main">一句话录入</text>
        <text class="tab-sub">文字描述到期信息</text>
        <view class="tab-time">
          <view class="tab-time-dot tab-time-dot-fast"></view>
          <text class="tab-time-text">约 1-2s</text>
        </view>
      </view>
    </view>

    <!-- ── OCR 模式：拍照识别入口 ── -->
    <template v-if="entryMode === 'ocr'">
      <view class="ocr-entry-banner" @tap="goOcr">
        <view class="oeb-icon-wrap">
          <view class="oeb-camera">
            <view class="oeb-bump"></view>
            <view class="oeb-lens-outer"><view class="oeb-lens-inner"></view></view>
          </view>
        </view>
        <view class="oeb-text">
          <text class="oeb-title">拍照识别保质期</text>
          <text class="oeb-sub">支持连续拍照，AI 自动提取到期日</text>
        </view>
        <text class="oeb-arrow">›</text>
      </view>

      <view class="ocr-hint-section">
        <view class="ocr-hint-icon-wrap">
          <view class="ohi-body">
            <view class="ohi-bump"></view>
            <view class="ohi-lens-outer"><view class="ohi-lens-inner"></view></view>
          </view>
        </view>
        <text class="ocr-hint-title">拍摄商品包装背面</text>
        <text class="ocr-hint-desc">可识别生产日期、保质期，自动计算到期日期</text>
      </view>
    </template>

    <!-- ── NL 模式：一句话录入 ── -->
    <template v-if="entryMode === 'text'">
      <!-- 输入区 -->
      <view v-if="!nlParseDone" class="nl-card">
        <textarea
          v-model="nlText"
          class="nl-textarea"
          :placeholder="nlPlaceholder"
          maxlength="200"
          auto-height
          :adjust-position="true"
        />
        <view class="nl-input-footer">
          <text class="nl-char-count">{{ nlText.length }}/200</text>
          <view class="nl-footer-right">
            <text v-if="nlText" class="nl-clear-btn" @tap="nlText = ''">清空</text>
            <text v-else class="voice-hint">键盘左下角可切语音</text>
          </view>
        </view>

        <view class="nl-examples" v-if="!nlText">
          <text class="nl-examples-title">试试这样说</text>
          <view
            v-for="(ex, idx) in nlExamples"
            :key="idx"
            class="nl-example-chip"
            @tap="nlText = ex"
          >
            <text>{{ ex }}</text>
          </view>
        </view>

        <button
          class="nl-parse-btn"
          :loading="nlParsing"
          :disabled="!nlText.trim() || nlParsing"
          @tap="handleNlParse"
        >
          {{ nlParsing ? '解析中...' : '智能解析' }}
        </button>
      </view>

      <!-- 确认卡片 -->
      <view v-if="nlParseDone" class="ncc-card">
        <!-- 顶部状态条 -->
        <view class="ncc-status-bar">
          <view class="ncc-status-left">
            <text class="ncc-status-spark">✨</text>
            <text class="ncc-status-text">解析完成</text>
          </view>
          <view class="ncc-reset" @tap="resetNlParse">
            <text class="ncc-reset-text">重新输入</text>
          </view>
        </view>

        <!-- 商品名 hero -->
        <view class="ncc-hero">
          <input
            v-model="nlResult.name"
            class="ncc-name-input"
            placeholder="物品名称"
            maxlength="40"
          />
          <view class="ncc-tag-row">
            <view v-if="nlResult.expiryType" class="ncc-chip">
              <text class="ncc-chip-text">{{ nlResult.expiryType }}</text>
              <text class="ncc-chip-ai">AI</text>
            </view>
          </view>
        </view>

        <!-- 到期日期（核心信息，突出显示） -->
        <view class="ncc-expiry-block">
          <text class="ncc-expiry-label">到期日期</text>
          <picker mode="date" :value="nlResult.expiryDate" @change="(e:any) => nlResult.expiryDate = e.detail.value">
            <view class="ncc-expiry-display">
              <text class="ncc-expiry-date" :class="{ 'ncc-placeholder': !nlResult.expiryDate }">
                {{ nlResult.expiryDate || '点击选择' }}
              </text>
              <text v-if="nlResult.expiryDate && nlDaysLeft !== null" class="ncc-countdown" :class="{ 'ncc-expired': nlDaysLeft < 0 }">
                {{ nlDaysLeft < 0 ? '已过期 ' + Math.abs(nlDaysLeft) + ' 天' : nlDaysLeft === 0 ? '今天到期' : nlDaysLeft + ' 天后到期' }}
              </text>
            </view>
          </picker>
        </view>

        <!-- 提前提醒 -->
        <view class="ncc-remind-section">
          <text class="ncc-remind-label">提前提醒</text>
          <view class="ncc-remind-inline">
            <text class="ncc-remind-pre">到期前</text>
            <input v-model="nlResult.remindDays" class="ncc-remind-input" type="number" placeholder="30" maxlength="3" />
            <text class="ncc-remind-suf">天提醒我</text>
          </view>
        </view>
      </view>
    </template>

    <!-- 提交按钮（NL 解析完成后显示） -->
    <view v-if="entryMode === 'text' && nlParseDone" class="submit-area">
      <button class="submit-btn" :loading="submitting" :disabled="!nlCanSubmit || submitting" @tap="handleNlSubmit">
        {{ submitting ? '保存中...' : '✨ 确认保存' }}
      </button>
    </view>

    <!-- 付费墙 -->
    <PaywallModal
      v-if="showPaywall"
      :scene="paywallScene"
      @close="showPaywall = false"

    />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import dayjs from 'dayjs'
import { useAssetStore } from '../../stores/useAssetStore'
import { useMembershipStore, type PaywallScene } from '../../stores/useMembershipStore'
import { cloudApi } from '../../api/cloud'
import PaywallModal from '../../components/ui/PaywallModal.vue'

const assetStore = useAssetStore()
const membershipStore = useMembershipStore()
const submitting = ref(false)
const showPaywall = ref(false)
const paywallScene = ref<PaywallScene>('expiry_limit')

// ── 录入模式 ──
const entryMode = ref<'ocr' | 'text'>('text')

function switchMode(mode: 'ocr' | 'text') {
  if (nlParsing.value) return
  entryMode.value = mode
}

function goOcr() {
  uni.navigateTo({ url: '/pages/expiry-ocr/index' })
}

// ── 一句话录入 ──
const nlText = ref('')
const nlParsing = ref(false)
const nlParseDone = ref(false)
const nlPlaceholder = '例如：上个月买的牛奶保质期6个月'
const nlExamples = [
  '上个月买的牛奶保质期6个月',
  '驾驶证2024年1月签发，有效期6年',
  '灭火器明年8月到期',
  '面膜生产日期去年5月，保质期3年',
]

const nlResult = reactive({
  name: '',
  expiryDate: '',
  expiryType: '',
  remindDays: '30',
})

const nlDaysLeft = computed(() => {
  if (!nlResult.expiryDate) return null
  return dayjs(nlResult.expiryDate).diff(dayjs(), 'day')
})

const nlCanSubmit = computed(() => {
  return nlResult.name.trim().length > 0 && nlResult.expiryDate.length > 0
})

async function handleNlParse() {
  const text = nlText.value.trim()
  if (!text) return
  if (!membershipStore.canUseAiOcr()) {
    paywallScene.value = 'ai_ocr_limit'
    showPaywall.value = true
    return
  }
  nlParsing.value = true
  try {
    const result = await cloudApi.aiTextParseExpiry(text)
    membershipStore.incrementAiOcrCount()
    nlResult.name = result.name
    nlResult.expiryDate = result.expiryDate
    nlResult.expiryType = result.expiryType
    nlResult.remindDays = String(result.remindDays || 30)
    nlParseDone.value = true
  } catch (e: any) {
    uni.showToast({ title: e?.message || '解析失败，请重试', icon: 'none' })
  } finally {
    nlParsing.value = false
  }
}

function resetNlParse() {
  nlParseDone.value = false
  nlText.value = ''
  nlResult.name = ''
  nlResult.expiryDate = ''
  nlResult.expiryType = ''
  nlResult.remindDays = '30'
}


async function handleNlSubmit() {
  if (!nlCanSubmit.value || submitting.value) return

  if (!membershipStore.canAddExpiry(assetStore.expiryAssets.length)) {
    paywallScene.value = 'expiry_limit'
    showPaywall.value = true
    return
  }

  submitting.value = true
  try {
    const remindDays = parseInt(nlResult.remindDays) || 30
    const typeLabel = nlResult.expiryType || '到期追踪'
    await assetStore.createAsset({
      name: nlResult.name.trim(),
      expiry_date: nlResult.expiryDate,
      expiry_type: typeLabel,
      expiry_remind_days: remindDays,
      purchase_price: null,
      purchase_date: null,
      preset_lifespan_days: null,
      source: 'ai_text',
    })
    uni.showToast({ title: '添加成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 800)
  } catch (e: any) {
    uni.showToast({ title: e?.message || '保存失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

onShareAppMessage(() => ({
  title: '到期提醒 — 数数家当，保质期到期前自动提醒',
  path: '/pages/add-expiry/index',
}))

onShareTimeline(() => ({
  title: '到期提醒 — 保质期管理，再也不怕过期',
}))
</script>

<style lang="scss" scoped>
.expiry-add-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
  padding: 32rpx $spacing-page calc(180rpx + env(safe-area-inset-bottom));
}

/* ══════════ Tab 切换 ══════════ */
.entry-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 28rpx;
}
.entry-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 0;
  border-radius: $radius-card;
  background-color: $color-bg-card;
  border: 2rpx solid $color-mist;
  transition: all 0.25s;
  &.active {
    border-color: $color-forest;
    background-color: rgba(58, 90, 64, 0.06);
    box-shadow: 0 2rpx 12rpx rgba(58, 90, 64, 0.12);
  }
}
.tab-main {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}
.tab-sub {
  font-size: 20rpx;
  color: $color-text-secondary;
  margin-top: 4rpx;
}
.entry-tab.active .tab-main {
  color: $color-forest;
}

.tab-time {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-top: 10rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  background-color: rgba(0, 0, 0, 0.03);
}
.entry-tab.active .tab-time {
  background-color: rgba(58, 90, 64, 0.06);
}
.tab-time-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.tab-time-dot-slow {
  background-color: #D4956A;
  box-shadow: 0 0 6rpx rgba(212, 149, 106, 0.4);
}
.tab-time-dot-fast {
  background-color: #5B9A5F;
  box-shadow: 0 0 6rpx rgba(91, 154, 95, 0.4);
  animation: fastDotPulse 1.6s ease-in-out infinite;
}
@keyframes fastDotPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.4); opacity: 0.7; }
}
.tab-time-text {
  font-size: 18rpx;
  color: $color-text-secondary;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

/* ══════════ OCR 入口 ══════════ */
.ocr-entry-banner {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  padding: 28rpx 24rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
  border: 2rpx solid rgba(58,90,64,0.15);
  &:active { opacity: 0.85; }
}
.oeb-icon-wrap { flex-shrink: 0; }
.oeb-camera {
  position: relative;
  width: 56rpx;
  height: 42rpx;
  border: 3rpx solid $color-forest;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.oeb-bump {
  position: absolute;
  top: -10rpx;
  left: 50%;
  margin-left: -12rpx;
  width: 24rpx;
  height: 10rpx;
  border: 3rpx solid $color-forest;
  border-bottom: none;
  border-radius: 4rpx 4rpx 0 0;
  background-color: $color-bg-card;
}
.oeb-lens-outer {
  width: 26rpx;
  height: 26rpx;
  border-radius: 50%;
  border: 3rpx solid $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
}
.oeb-lens-inner {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background-color: $color-forest;
  opacity: 0.6;
}
.oeb-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.oeb-title {
  font-size: 28rpx;
  font-weight: 700;
  color: $color-text-primary;
}
.oeb-sub {
  font-size: 22rpx;
  color: $color-text-secondary;
}
.oeb-arrow {
  font-size: 36rpx;
  color: $color-text-secondary;
}

/* OCR 空态提示 */
.ocr-hint-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 40rpx;
  gap: 16rpx;
}
.ocr-hint-icon-wrap {
  margin-bottom: 8rpx;
}
.ohi-body {
  position: relative;
  width: 96rpx;
  height: 72rpx;
  border: 4rpx solid $color-mist;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ohi-bump {
  position: absolute;
  top: -14rpx;
  left: 50%;
  margin-left: -18rpx;
  width: 36rpx;
  height: 14rpx;
  background-color: $color-bg-base;
  border: 4rpx solid $color-mist;
  border-bottom: none;
  border-radius: 7rpx 7rpx 0 0;
}
.ohi-lens-outer {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  border: 4rpx solid $color-mist;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ohi-lens-inner {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background-color: $color-mist;
  opacity: 0.5;
}
.ocr-hint-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-text-primary;
}
.ocr-hint-desc {
  font-size: 24rpx;
  color: $color-text-secondary;
  text-align: center;
}

/* ══════════ NL 输入区 ══════════ */
.nl-card {
  border-radius: $radius-card;
  background-color: $color-bg-card;
  box-shadow: 0 2rpx 16rpx rgba(0,0,0,0.06);
  padding: 28rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.nl-textarea {
  width: 100%;
  min-height: 120rpx;
  font-size: 30rpx;
  color: $color-text-primary;
  line-height: 1.6;
  border: none;
  background: transparent;
}
.nl-input-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: -4rpx;
}
.nl-char-count {
  font-size: 20rpx;
  color: $color-text-secondary;
}
.nl-footer-right {
  display: flex;
  align-items: center;
}
.nl-clear-btn {
  font-size: 22rpx;
  color: $color-forest;
  font-weight: 500;
  padding: 4rpx 8rpx;
  &:active { opacity: 0.6; }
}
.voice-hint {
  font-size: 20rpx;
  color: $color-text-secondary;
}
.nl-examples {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.nl-examples-title {
  font-size: 24rpx;
  color: $color-text-secondary;
  font-weight: 500;
}
.nl-example-chip {
  padding: 12rpx 20rpx;
  border-radius: 32rpx;
  background-color: rgba(58, 90, 64, 0.06);
  border: 1rpx solid rgba(58, 90, 64, 0.15);
  align-self: flex-start;
  text {
    font-size: 24rpx;
    color: $color-forest;
  }
  &:active { background-color: rgba(58, 90, 64, 0.12); }
}
.nl-parse-btn {
  width: 100%;
  height: 84rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: $color-mist;
  font-size: 30rpx;
  font-weight: 600;
  border: none;
  margin-top: 4rpx;
  &::after { border: none; }
  &[disabled] {
    background-color: $color-mist;
    color: $color-text-secondary;
  }
}

/* ══════════ 确认卡片 ══════════ */
.ncc-card {
  border-radius: 24rpx;
  background-color: $color-bg-card;
  box-shadow: 0 8rpx 40rpx rgba(58, 90, 64, 0.08), 0 2rpx 8rpx rgba(0,0,0,0.04);
  overflow: hidden;
  animation: nccSlideIn 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes nccSlideIn {
  from { opacity: 0; transform: translateY(48rpx) scale(0.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.ncc-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 28rpx;
  background: linear-gradient(135deg, rgba(58, 90, 64, 0.05), rgba(88, 129, 87, 0.02));
}
.ncc-status-left {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.ncc-status-spark {
  font-size: 28rpx;
  animation: nccSparkle 2.5s ease-in-out infinite;
}
@keyframes nccSparkle {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.2) rotate(10deg); }
}
.ncc-status-text {
  font-size: 22rpx;
  font-weight: 600;
  color: $color-forest;
  letter-spacing: 1rpx;
}
.ncc-reset {
  padding: 6rpx 18rpx;
  border-radius: 20rpx;
  background-color: rgba(58, 90, 64, 0.06);
  &:active { background-color: rgba(58, 90, 64, 0.14); }
}
.ncc-reset-text {
  font-size: 22rpx;
  color: $color-forest;
  font-weight: 500;
}

/* ── 商品名 hero ── */
.ncc-hero {
  padding: 24rpx 28rpx 20rpx;
}
.ncc-name-input {
  width: 100%;
  font-size: 40rpx;
  font-weight: 700;
  color: $color-text-primary;
  border: none;
  background: transparent;
  line-height: 1.3;
}
.ncc-tag-row {
  display: flex;
  gap: 10rpx;
  margin-top: 14rpx;
  flex-wrap: wrap;
}
.ncc-chip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 6rpx 18rpx;
  border-radius: 20rpx;
  background-color: rgba(58, 90, 64, 0.07);
}
.ncc-chip-text {
  font-size: 22rpx;
  font-weight: 600;
  color: $color-forest;
}
.ncc-chip-ai {
  font-size: 16rpx;
  font-weight: 700;
  color: #fff;
  background-color: $color-forest;
  padding: 2rpx 8rpx;
  border-radius: 8rpx;
  line-height: 1.3;
}

/* ── 到期日期（突出） ── */
.ncc-expiry-block {
  padding: 4rpx 28rpx 24rpx;
}
.ncc-expiry-label {
  font-size: 22rpx;
  color: $color-text-secondary;
  font-weight: 500;
  margin-bottom: 8rpx;
  display: block;
}
.ncc-expiry-display {
  display: flex;
  align-items: baseline;
  gap: 16rpx;
}
.ncc-expiry-date {
  font-size: 48rpx;
  font-weight: 800;
  color: $color-text-primary;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  &.ncc-placeholder { color: $color-text-secondary; font-weight: 400; font-size: 30rpx; }
}
.ncc-countdown {
  font-size: 22rpx;
  font-weight: 600;
  color: $color-forest;
  background-color: rgba(58, 90, 64, 0.08);
  padding: 4rpx 14rpx;
  border-radius: 16rpx;
  white-space: nowrap;
  flex-shrink: 0;
  &.ncc-expired {
    color: $color-alert;
    background-color: rgba(200, 80, 60, 0.08);
  }
}

/* ── 提前提醒 ── */
.ncc-remind-section {
  padding: 20rpx 28rpx;
  border-top: 1rpx solid rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.ncc-remind-label {
  font-size: 22rpx;
  color: $color-text-secondary;
  font-weight: 500;
  flex-shrink: 0;
}
.ncc-remind-inline {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex: 1;
}
.ncc-remind-pre, .ncc-remind-suf {
  font-size: 26rpx;
  color: $color-text-secondary;
  flex-shrink: 0;
}
.ncc-remind-input {
  width: 80rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: $color-text-primary;
  text-align: center;
  border-bottom: 2rpx solid $color-mist;
}

/* ══════════ 提交 ══════════ */
.submit-area {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx $spacing-page calc(20rpx + env(safe-area-inset-bottom));
  background: linear-gradient(transparent, $color-bg-base 30%);
}
.submit-btn {
  width: 100%;
  height: 96rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
  &[disabled] { opacity: 0.5; }
}
</style>
