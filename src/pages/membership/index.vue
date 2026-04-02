<template>
  <view class="membership-page">
    <scroll-view class="mem-scroll" scroll-y>

      <!-- ══════ 沉浸式顶部 ══════ -->
      <view class="mem-hero">
        <view class="hero-bg">
          <view class="hero-grain"></view>
          <view class="hero-glow"></view>
          <view class="hero-glow hero-glow-2"></view>
        </view>
        <view class="hero-content">
          <view :style="{ height: statusBarH + 'px' }" />
          <view class="hero-nav">
            <view class="nav-back" @tap="goBack">
              <RiIcon name="arrow-left-s-line" :size="40" color="rgba(255,255,255,0.8)" />
            </view>
          </view>

          <!-- VIP 已激活 → 会员卡 -->
          <view v-if="membershipStore.status === 'vip'" class="hero-vip-zone">
            <view class="vip-member-card">
              <view class="vmc-bg-line vmc-l1"></view>
              <view class="vmc-bg-line vmc-l2"></view>
              <view class="vmc-bg-line vmc-l3"></view>
              <view class="vmc-top">
                <view class="vmc-brand">
                  <text class="vmc-brand-text">数数家当</text>
                  <text class="vmc-brand-dot">·</text>
                  <text class="vmc-brand-vip">VIP</text>
                </view>
                <RiIcon name="vip-crown-line" :size="28" color="rgba(196,164,109,0.6)" />
              </view>
              <view class="vmc-middle">
                <text class="vmc-name">{{ authStore.displayName }}</text>
              </view>
              <view class="vmc-bottom">
                <text class="vmc-expire">{{ membershipStore.vipExpireText }}</text>
                <view class="vmc-chip">
                  <view class="vmc-chip-dot"></view>
                  <text class="vmc-chip-text">已激活</text>
                </view>
              </view>
            </view>
          </view>

          <!-- 非VIP → 价值主张 -->
          <view v-else class="hero-pitch">
            <text class="hero-eyebrow">数数家当</text>
            <text class="hero-headline">你的每一件物品<text class="hero-hl-em">都值得被认真对待</text></text>
            <text class="hero-sub-pitch">已有 <text class="hero-num">{{ totalUserAssets }}</text> 件物品正在被追踪</text>
          </view>
        </view>
      </view>

      <view class="mem-body">

        <!-- ══════ 痛点提示（超限用户）══════ -->
        <view v-if="isOverLimit && membershipStore.status !== 'vip'" class="pain-card">
          <view class="pain-icon">
            <RiIcon name="error-warning-line" :size="28" color="#D4654A" />
          </view>
          <view class="pain-text">
            <text class="pain-main">你已超出免费额度</text>
            <text class="pain-detail">资产 {{ assetCount }}/{{ membershipStore.FREE_ASSET_LIMIT }} · 到期 {{ expiryCount }}/{{ membershipStore.FREE_EXPIRY_LIMIT }}，部分功能受限</text>
          </view>
        </view>

        <!-- ══════ 权益对比表 ══════ -->
        <view v-if="membershipStore.status !== 'vip'" class="compare-section">
          <view class="compare-header">
            <text class="compare-col-name"></text>
            <text class="compare-col-label compare-free">免费版</text>
            <text class="compare-col-label compare-vip">VIP</text>
          </view>
          <view v-for="(row, i) in compareRows" :key="i" class="compare-row">
            <text class="compare-feat">{{ row.name }}</text>
            <view class="compare-cell compare-cell-free">
              <text class="compare-val compare-val-free">{{ row.free }}</text>
            </view>
            <view class="compare-cell compare-cell-vip">
              <RiIcon v-if="row.vip === true" name="check-line" :size="24" color="#3A5A40" />
              <text v-else class="compare-val compare-val-vip">{{ row.vip }}</text>
            </view>
          </view>
        </view>

        <!-- ══════ 价格区 ══════ -->
        <view v-if="membershipStore.status !== 'vip'" class="price-zone">
          <view class="price-main-row">
            <view class="price-left">
              <text class="price-label">终身会员</text>
              <view class="price-number-row">
                <text class="price-yen">¥</text>
                <text class="price-big">{{ displayPrice.lifetime }}</text>
              </view>
              <text class="price-original">¥168</text>
            </view>
            <view class="price-right">
              <view class="price-pill">
                <text class="price-pill-text">每天不到 1 分钱</text>
              </view>
              <text class="price-once">一次购买，永久使用</text>
            </view>
          </view>
          <view class="price-tag-row">
            <view class="price-tag">
              <RiIcon name="shield-check-line" :size="20" color="#3A5A40" />
              <text class="price-tag-text">微信安全支付</text>
            </view>
            <view class="price-tag">
              <RiIcon name="time-line" :size="20" color="#3A5A40" />
              <text class="price-tag-text">即时开通</text>
            </view>
            <view class="price-tag">
              <RiIcon name="heart-line" :size="20" color="#3A5A40" />
              <text class="price-tag-text">终身免费升级</text>
            </view>
          </view>
        </view>

        <!-- ══════ 优惠码 ══════ -->
        <view v-if="membershipStore.status !== 'vip'" class="promo-section">
          <view v-if="!promoExpanded && !promoApplied" class="promo-trigger" @tap="promoExpanded = true">
            <text class="promo-trigger-text">有优惠码？</text>
          </view>
          <view v-if="promoExpanded && !promoApplied" class="promo-input-row">
            <input class="promo-input" v-model="promoInput" placeholder="输入优惠码" maxlength="20" :disabled="promoChecking" @confirm="checkPromo" />
            <view class="promo-apply-btn" :class="{ disabled: !promoInput || promoChecking }" @tap="checkPromo">
              <text class="promo-apply-text">{{ promoChecking ? '验证中' : '应用' }}</text>
            </view>
          </view>
          <view v-if="promoApplied" class="promo-applied">
            <view class="promo-applied-left">
              <view class="promo-check-icon"><RiIcon name="check-line" :size="20" color="#FFFFFF" /></view>
              <view class="promo-applied-info">
                <text class="promo-code-text">{{ promoInput.toUpperCase() }}</text>
                <text class="promo-discount-text">{{ promoDiscountText }}</text>
              </view>
            </view>
            <view class="promo-remove" @tap="removePromo"><text class="promo-remove-text">移除</text></view>
          </view>
          <text v-if="promoError" class="promo-error">{{ promoError }}</text>
        </view>

        <!-- ══════ CTA 按钮 ══════ -->
        <button v-if="membershipStore.status !== 'vip'" class="buy-btn" :loading="buying" :disabled="buying" hover-class="none" @tap="handleBuy">
          <text class="buy-btn-text">{{ buyBtnText }}</text>
        </button>

        <!-- ══════ VIP 已开通权益 ══════ -->
        <view v-if="membershipStore.status === 'vip'" class="vip-unlocked">
          <view class="vip-ul-header">
            <view class="vip-ul-line"></view>
            <text class="vip-ul-title">已解锁全部权益</text>
            <view class="vip-ul-line"></view>
          </view>

          <view class="vip-ul-list">
            <view v-for="(item, i) in benefitCards" :key="i" class="vip-ul-row">
              <view class="vip-ul-check">
                <RiIcon name="check-line" :size="20" color="#FFFFFF" />
              </view>
              <view class="vip-ul-info">
                <text class="vip-ul-name">{{ item.name }}</text>
                <text class="vip-ul-desc">{{ item.vipDesc }}</text>
              </view>
            </view>
          </view>

          <view class="vip-ul-footer">
            <text class="vip-ul-footer-text">所有未来新功能自动解锁，无需额外付费</text>
          </view>
        </view>

        <view class="footer-safe"></view>
      </view>

      <!-- ══════ 支付成功弹层 ══════ -->
      <view v-if="showSuccess" class="success-overlay" @tap="showSuccess = false">
        <view class="success-card" @tap.stop>
          <view class="success-icon-wrap">
            <view class="success-circle"><RiIcon name="check-line" :size="48" color="#FFFFFF" /></view>
          </view>
          <text class="success-title">开通成功</text>
          <text class="success-desc">{{ successDesc }}</text>
          <view class="success-btn" @tap="onSuccessClose"><text class="success-btn-text">开始使用</text></view>
        </view>
      </view>

    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useMembershipStore, PLAN_PRICES, PLAN_NAMES } from '../../stores/useMembershipStore'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { cloudApi } from '../../api/cloud'
import { supabaseRestGet } from '../../api/supabase'
import RiIcon from '../../components/ui/RiIcon.vue'

declare const wx: any

const membershipStore = useMembershipStore()
const assetStore = useAssetStore()
const authStore = useAuthStore()
const selectedPlan = ref<'lifetime'>('lifetime')
const statusBarH = ref(0)

onLoad(() => {})

onMounted(() => {
  membershipStore.fetchMembership()
  const info = uni.getWindowInfo()
  statusBarH.value = info.statusBarHeight ?? 0
})

const buying = ref(false)
const showSuccess = ref(false)
const successPlan = ref('')

const promoExpanded = ref(false)
const promoInput = ref('')
const promoChecking = ref(false)
const promoApplied = ref(false)
const promoError = ref('')
const promoData = ref<{ discount_type: string; discount_value: number; code: string } | null>(null)

const assetCount = computed(() => assetStore.priceAssets.length)
const expiryCount = computed(() => assetStore.expiryAssets.length)
const totalUserAssets = computed(() => assetStore.priceAssets.length + assetStore.expiryAssets.length)
const isOverLimit = computed(() => assetCount.value > membershipStore.FREE_ASSET_LIMIT || expiryCount.value > membershipStore.FREE_EXPIRY_LIMIT)

const compareRows = [
  { name: '资产录入', free: '5 件', vip: '无限' },
  { name: '到期追踪', free: '5 件', vip: '无限' },
  { name: 'AI 拍照识别', free: '3次/月', vip: '无限' },
  { name: '物品封面图', free: '—', vip: true },
  { name: '家庭共享', free: '—', vip: true },
  { name: '维护保养记录', free: '—', vip: true },
]

const displayPrice = computed(() => ({
  lifetime: (PLAN_PRICES.lifetime / 100).toFixed(1),
}))

const finalPrice = computed(() => {
  const original = PLAN_PRICES[selectedPlan.value]
  if (!promoApplied.value || !promoData.value) return original
  const p = promoData.value
  if (p.discount_type === 'fixed_price') return Math.max(1, p.discount_value)
  if (p.discount_type === 'percentage') return Math.max(1, Math.round(original * p.discount_value / 100))
  return original
})

const promoDiscountText = computed(() => {
  if (!promoData.value) return ''
  const original = PLAN_PRICES[selectedPlan.value]
  const saved = original - finalPrice.value
  if (saved <= 0) return '无折扣'
  return `已优惠 ¥${(saved / 100).toFixed(2)}`
})

const buyBtnText = computed(() => {
  if (buying.value) return '处理中...'
  const price = (finalPrice.value / 100).toFixed(finalPrice.value % 100 === 0 ? 0 : 1)
  return `立即开通终身会员 ¥${price}`
})

const successDesc = computed(() => {
  return '终身会员已激活，所有功能永久免费使用'
})

const benefitCards = [
  { name: '无限资产录入', vipDesc: '不限数量，想记就记', icon: 'dashboard-line' },
  { name: '无限到期追踪', vipDesc: '所有物品到期智能提醒', icon: 'time-line' },
  { name: 'AI 拍照识别', vipDesc: '无限次数，拍照即录入', icon: 'camera-line' },
  { name: '物品封面图', vipDesc: '为每件物品添加照片', icon: 'image-line' },
  { name: '家庭共享空间', vipDesc: '全家人一起管理家当', icon: 'home-4-line' },
  { name: '维护保养记录', vipDesc: '记录每次维修与保养', icon: 'shield-check-line' },
]

function goBack() { uni.navigateBack() }

async function checkPromo() {
  const code = promoInput.value.trim().toUpperCase()
  if (!code || promoChecking.value) return
  promoChecking.value = true
  promoError.value = ''
  try {
    let rows: any[] | null = null
    try {
      rows = await supabaseRestGet<any>('promo_codes', { code, active: 'true' })
    } catch {
      promoError.value = '网络异常，请重试'
      return
    }
    if (!rows || rows.length === 0) { promoError.value = '优惠码无效'; return }
    const data = rows[0]
    if (data.apply_to && data.apply_to !== selectedPlan.value) {
      promoError.value = `该优惠码仅适用于${PLAN_NAMES[data.apply_to] || data.apply_to}`
      return
    }
    if (data.max_uses && data.used_count >= data.max_uses) { promoError.value = '优惠码已被使用完'; return }
    const now = Date.now()
    if (data.starts_at && new Date(data.starts_at).getTime() > now) { promoError.value = '优惠码尚未生效'; return }
    if (data.expires_at && new Date(data.expires_at).getTime() < now) { promoError.value = '优惠码已过期'; return }
    promoData.value = { discount_type: data.discount_type, discount_value: data.discount_value, code: data.code }
    promoApplied.value = true
    promoExpanded.value = false
    uni.vibrateShort({ type: 'light' })
  } catch {
    promoError.value = '验证失败，请重试'
  } finally {
    promoChecking.value = false
  }
}

function removePromo() {
  promoApplied.value = false
  promoData.value = null
  promoError.value = ''
  promoInput.value = ''
  promoExpanded.value = false
}

async function handleBuy() {
  if (buying.value) return
  buying.value = true
  try {
    const code = promoApplied.value ? promoInput.value.trim().toUpperCase() : undefined
    const orderRes = await cloudApi.createOrder(selectedPlan.value, authStore.userId!, code)
    if (orderRes.error || !orderRes.payParams || !orderRes.orderId) {
      uni.showToast({ title: orderRes.error || '创建订单失败', icon: 'none' })
      return
    }
    await new Promise<void>((resolve, reject) => {
      wx.requestPayment({ ...orderRes.payParams, success: () => resolve(), fail: (err: any) => reject(err) })
    })
    uni.showLoading({ title: '正在激活...', mask: true })
    const verifyRes = await cloudApi.verifyPayment(orderRes.orderId)
    uni.hideLoading()
    if (verifyRes.error) {
      // 云函数超时/查单延迟时，pay-notify 可能已激活；拉一次会员态避免误报失败
      await membershipStore.fetchMembership()
      if (membershipStore.status === 'vip') {
        successPlan.value = selectedPlan.value
        showSuccess.value = true
        uni.vibrateShort({ type: 'heavy' })
        return
      }
      uni.showToast({ title: verifyRes.error, icon: 'none', duration: 3000 })
      return
    }
    await membershipStore.fetchMembership()
    successPlan.value = selectedPlan.value
    showSuccess.value = true
    uni.vibrateShort({ type: 'heavy' })
  } catch (err: any) {
    const msg = err?.errMsg || ''
    if (!msg.includes('cancel')) uni.showToast({ title: '支付未完成', icon: 'none' })
  } finally {
    buying.value = false
  }
}

function onSuccessClose() {
  showSuccess.value = false
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
$vip-gold: #C4A46D;
$vip-gold-light: #D4BC8A;

.membership-page { min-height: 100vh; background: $color-bg-base; }
.mem-scroll { height: 100vh; }

/* ══════════ Hero ══════════ */
.mem-hero {
  position: relative;
  overflow: hidden;
}

.hero-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(170deg, #0F1F14 0%, #1A2E1F 35%, #243D29 65%, #2E4A33 100%);
}

.hero-grain {
  position: absolute;
  inset: 0;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.hero-glow {
  position: absolute;
  width: 500rpx;
  height: 500rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(196,164,109,0.12) 0%, transparent 65%);
  top: -180rpx;
  right: -100rpx;
  animation: glowDrift 6s ease-in-out infinite;
}
.hero-glow-2 {
  width: 360rpx;
  height: 360rpx;
  top: auto;
  bottom: -80rpx;
  left: -60rpx;
  right: auto;
  background: radial-gradient(circle, rgba(196,164,109,0.08) 0%, transparent 60%);
  animation-delay: 3s;
}
@keyframes glowDrift {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 0.9; transform: scale(1.1); }
}

.hero-content {
  position: relative;
  display: flex;
  flex-direction: column;
}

.hero-nav {
  width: 100%;
  padding: 8rpx $spacing-page 0;
}

.nav-back {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
  &:active { background: rgba(255,255,255,0.08); }
}

/* Hero - 非VIP 价值主张 */
.hero-pitch {
  padding: 32rpx $spacing-page 72rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.hero-eyebrow {
  font-size: 22rpx;
  font-weight: 600;
  color: $vip-gold;
  letter-spacing: 6rpx;
  text-transform: uppercase;
}

.hero-headline {
  font-size: 40rpx;
  font-weight: 800;
  color: rgba(255,255,255,0.92);
  line-height: 1.35;
  letter-spacing: 1rpx;
}

.hero-hl-em {
  color: $vip-gold;
}

.hero-sub-pitch {
  font-size: 24rpx;
  color: rgba(255,255,255,0.35);
  margin-top: 8rpx;
}

.hero-num {
  color: $vip-gold;
  font-weight: 700;
}

/* Hero - VIP 会员卡 */
.hero-vip-zone {
  padding: 24rpx $spacing-page 72rpx;
}

.vip-member-card {
  position: relative;
  background: linear-gradient(145deg, #1C1608 0%, #2A2010 40%, #3A2D15 100%);
  border-radius: 24rpx;
  padding: 36rpx 32rpx 28rpx;
  overflow: hidden;
  border: 1rpx solid rgba(196,164,109,0.15);
}

.vmc-bg-line {
  position: absolute;
  height: 1rpx;
  background: linear-gradient(90deg, transparent, rgba(196,164,109,0.08), transparent);
  left: 0;
  right: 0;
}
.vmc-l1 { top: 33%; }
.vmc-l2 { top: 55%; }
.vmc-l3 { top: 78%; }

.vmc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 36rpx;
}

.vmc-brand {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.vmc-brand-text {
  font-size: 20rpx;
  font-weight: 500;
  color: rgba(196,164,109,0.5);
  letter-spacing: 3rpx;
}

.vmc-brand-dot {
  color: rgba(196,164,109,0.3);
  font-size: 20rpx;
}

.vmc-brand-vip {
  font-size: 20rpx;
  font-weight: 800;
  color: $vip-gold;
  letter-spacing: 4rpx;
}

.vmc-middle {
  margin-bottom: 32rpx;
}

.vmc-name {
  font-size: 40rpx;
  font-weight: 700;
  color: rgba(255,255,255,0.9);
  letter-spacing: 3rpx;
}

.vmc-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.vmc-expire {
  font-size: 22rpx;
  color: rgba(196,164,109,0.5);
  letter-spacing: 1rpx;
}

.vmc-chip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 6rpx 18rpx;
  border-radius: 16rpx;
  background: rgba(196,164,109,0.1);
  border: 1rpx solid rgba(196,164,109,0.2);
}

.vmc-chip-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: #5CB85C;
  box-shadow: 0 0 8rpx rgba(92,184,92,0.5);
}

.vmc-chip-text {
  font-size: 20rpx;
  font-weight: 600;
  color: $vip-gold;
  letter-spacing: 1rpx;
}

/* ══════════ Body ══════════ */
.mem-body {
  padding: 0 $spacing-page;
  display: flex;
  flex-direction: column;
  gap: 28rpx;
  margin-top: -36rpx;
  position: relative;
}

.footer-safe {
  height: calc(40rpx + env(safe-area-inset-bottom));
}

/* ══════ 痛点卡 ══════ */
.pain-card {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx 28rpx;
  border-radius: $radius-card;
  background: #FFF8F5;
  border: 2rpx solid rgba(212,101,74,0.15);
}

.pain-icon { flex-shrink: 0; }

.pain-text {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.pain-main {
  font-size: 26rpx;
  font-weight: 700;
  color: #B8442A;
}

.pain-detail {
  font-size: 22rpx;
  color: #C4715C;
  line-height: 1.4;
}

/* ══════ 对比表 ══════ */
.compare-section {
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: $card-shadow;
  overflow: hidden;
}

.compare-header {
  display: flex;
  align-items: center;
  padding: 24rpx 28rpx 16rpx;
  border-bottom: 2rpx solid rgba(218,215,205,0.5);
}

.compare-col-name { flex: 1; }

.compare-col-label {
  width: 120rpx;
  text-align: center;
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.compare-free { color: $color-text-secondary; }

.compare-vip {
  color: #fff;
  background: linear-gradient(135deg, #2B3A2E, #3A5A40);
  border-radius: 8rpx;
  padding: 6rpx 0;
}

.compare-row {
  display: flex;
  align-items: center;
  padding: 22rpx 28rpx;
  border-bottom: 1rpx solid rgba(218,215,205,0.35);

  &:last-child { border-bottom: none; }
}

.compare-feat {
  flex: 1;
  font-size: 26rpx;
  font-weight: 500;
  color: $color-text-primary;
}

.compare-cell {
  width: 120rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.compare-val {
  font-size: 24rpx;
  font-weight: 600;
  text-align: center;
}

.compare-val-free { color: $color-text-hint; }
.compare-val-vip { color: #3A5A40; font-weight: 700; }

/* ══════ 价格区 ══════ */
.price-zone {
  background: linear-gradient(155deg, #1A2B1E 0%, #253B29 60%, #2F4E38 100%);
  border-radius: 24rpx;
  padding: 36rpx 32rpx 28rpx;
  border: 2rpx solid rgba(196,164,109,0.2);
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.price-main-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.price-left {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.price-label {
  font-size: 24rpx;
  font-weight: 600;
  color: rgba(255,255,255,0.55);
  letter-spacing: 2rpx;
}

.price-number-row {
  display: flex;
  align-items: baseline;
  gap: 2rpx;
  margin-top: 4rpx;
}

.price-yen {
  font-size: 32rpx;
  font-weight: 700;
  color: $vip-gold;
}

.price-big {
  font-size: 72rpx;
  font-weight: 900;
  color: $vip-gold;
  line-height: 1;
  letter-spacing: -2rpx;
}

.price-original {
  font-size: 22rpx;
  color: rgba(255,255,255,0.25);
  text-decoration: line-through;
}

.price-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8rpx;
  padding-top: 8rpx;
}

.price-pill {
  background: rgba(196,164,109,0.15);
  border: 1rpx solid rgba(196,164,109,0.25);
  border-radius: 20rpx;
  padding: 8rpx 20rpx;
}

.price-pill-text {
  font-size: 22rpx;
  font-weight: 600;
  color: $vip-gold;
}

.price-once {
  font-size: 20rpx;
  color: rgba(255,255,255,0.35);
}

.price-tag-row {
  display: flex;
  justify-content: space-between;
  padding-top: 16rpx;
  border-top: 1rpx solid rgba(255,255,255,0.06);
}

.price-tag {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.price-tag-text {
  font-size: 20rpx;
  color: rgba(255,255,255,0.4);
}

/* ══════ CTA ══════ */
.buy-btn {
  width: 100%;
  height: 104rpx;
  border-radius: 52rpx;
  background: linear-gradient(135deg, $vip-gold 0%, #D8C088 50%, $vip-gold 100%);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 104rpx;
  padding: 0;
  margin: 4rpx 0 0;
  box-shadow: 0 12rpx 40rpx rgba(196, 164, 109, 0.4);

  &::after { border: none; }
  &:active { transform: scale(0.97); opacity: 0.9; }
  &[disabled] { opacity: 0.5; }
}

.buy-btn-text {
  font-size: 32rpx;
  font-weight: 800;
  color: #1A1408;
  letter-spacing: 1rpx;
}

/* ══════ VIP 权益列表 ══════ */
.vip-unlocked {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.vip-ul-header {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.vip-ul-line {
  flex: 1;
  height: 1rpx;
  background: linear-gradient(90deg, transparent, rgba(196,164,109,0.25), transparent);
}

.vip-ul-title {
  font-size: 24rpx;
  font-weight: 600;
  color: $color-text-secondary;
  letter-spacing: 2rpx;
  flex-shrink: 0;
}

.vip-ul-list {
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: $card-shadow;
  overflow: hidden;
}

.vip-ul-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 26rpx 28rpx;
  border-bottom: 1rpx solid rgba(218,215,205,0.35);

  &:last-child { border-bottom: none; }
}

.vip-ul-check {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: #3A5A40;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vip-ul-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.vip-ul-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.vip-ul-desc {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.vip-ul-footer {
  text-align: center;
  padding: 8rpx 0 16rpx;
}

.vip-ul-footer-text {
  font-size: 22rpx;
  color: $color-text-hint;
  letter-spacing: 1rpx;
}

/* ══════ 优惠码 ══════ */
.promo-section {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.promo-trigger { align-self: center; padding: 8rpx 0; }
.promo-trigger-text {
  font-size: 24rpx;
  color: $color-text-secondary;
  text-decoration: underline;
  text-underline-offset: 4rpx;
}

.promo-input-row {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.promo-input {
  flex: 1;
  height: 76rpx;
  padding: 0 24rpx;
  border-radius: $radius-md;
  border: 2rpx solid $color-mist;
  background: $color-bg-card;
  font-size: 28rpx;
  color: $color-text-primary;
  letter-spacing: 2rpx;
  text-transform: uppercase;
}

.promo-apply-btn {
  height: 76rpx;
  padding: 0 32rpx;
  border-radius: $radius-md;
  background: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &.disabled { opacity: 0.4; }
  &:active { opacity: 0.8; }
}
.promo-apply-text {
  font-size: 26rpx;
  font-weight: 600;
  color: #fff;
}

.promo-applied {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 24rpx;
  border-radius: $radius-md;
  background: rgba(58,90,64,0.06);
  border: 2rpx solid rgba(58,90,64,0.15);
}

.promo-applied-left {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.promo-check-icon {
  width: 32rpx;
  height: 32rpx;
  border-radius: 50%;
  background: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.promo-applied-info {
  display: flex;
  flex-direction: column;
  gap: 2rpx;
}

.promo-code-text {
  font-size: 26rpx;
  font-weight: 700;
  color: $color-text-primary;
  letter-spacing: 1rpx;
}

.promo-discount-text {
  font-size: 22rpx;
  color: $color-forest;
  font-weight: 500;
}

.promo-remove { padding: 8rpx 16rpx; }
.promo-remove-text {
  font-size: 22rpx;
  color: $color-text-secondary;
  text-decoration: underline;
}

.promo-error {
  font-size: 22rpx;
  color: #C97C6D;
  padding-left: 4rpx;
}

/* ══════ 支付成功 ══════ */
.success-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.success-card {
  width: 560rpx;
  background: $color-bg-card;
  border-radius: 32rpx;
  padding: 60rpx 40rpx 44rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.success-icon-wrap { margin-bottom: 8rpx; }

.success-circle {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, $vip-gold, $vip-gold-light);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 32rpx rgba(196, 164, 109, 0.4);
}

.success-title {
  font-size: 36rpx;
  font-weight: 800;
  color: $color-text-primary;
}

.success-desc {
  font-size: 26rpx;
  color: $color-text-secondary;
  text-align: center;
  line-height: 1.5;
}

.success-btn {
  margin-top: 16rpx;
  width: 100%;
  height: 88rpx;
  border-radius: $radius-btn;
  background: linear-gradient(135deg, $vip-gold, $vip-gold-light);
  display: flex;
  align-items: center;
  justify-content: center;
  &:active { opacity: 0.85; }
}

.success-btn-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #fff;
}
</style>
