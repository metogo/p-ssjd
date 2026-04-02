<template>
  <view class="stats-page">
    <view :style="{ height: statusBarHeight + 'px' }" />

    <!-- 页头 -->
    <view class="page-header">
      <view class="header-back" @tap="goBack">
        <RiIcon name="arrow-left-s-line" :size="40" color="#2C2C2C" />
      </view>
      <text class="page-title">我的统计</text>
      <view class="header-placeholder" />
    </view>

    <view v-if="!authStore.isLoggedIn" class="empty-wrap">
      <RiIcon name="bar-chart-box-line" :size="80" color="#DAD7CD" />
      <text class="empty-text">登录后查看统计数据</text>
    </view>

    <view v-else-if="assetStore.loading" class="empty-wrap">
      <text class="empty-text">数据加载中…</text>
    </view>

    <scroll-view v-else scroll-y class="content" :style="{ height: scrollHeight + 'px' }">

      <!-- ══ 一、资产财务总览（唯一视角）══ -->
      <view class="finance-card">
        <view class="fc-header">
          <view>
            <text class="fc-title">资产财务总览</text>
            <text class="fc-sub">基于 {{ priceAssetCount }} 件有价格的物品</text>
          </view>
          <view class="fc-depreciation-badge">
            <text class="fc-dep-num">{{ depreciationRateDisplay }}</text>
            <text class="fc-dep-label">已折旧</text>
          </view>
        </view>

        <!-- 三项数字 -->
        <view class="fc-nums">
          <view class="fc-num-item">
            <text class="fc-num">¥{{ formatPrice(totalInvested) }}</text>
            <text class="fc-num-label">累计投入</text>
          </view>
          <view class="fc-divider"></view>
          <view class="fc-num-item">
            <text class="fc-num fc-num-red">¥{{ formatPrice(totalDepreciated) }}</text>
            <text class="fc-num-label">已折旧</text>
          </view>
          <view class="fc-divider"></view>
          <view class="fc-num-item">
            <text class="fc-num fc-num-green">¥{{ formatPrice(totalResidual) }}</text>
            <text class="fc-num-label">剩余价值</text>
          </view>
        </view>

        <!-- 折旧进度条 -->
        <view class="fc-bar-wrap">
          <view class="fc-bar-dep" :style="{ width: Math.max(depreciationRatePct, depreciationRatePct > 0 ? 3 : 0) + '%' }"></view>
        </view>
      </view>

      <!-- ══ 二、消费时间线（唯一视角）══ -->
      <view v-if="monthlyStats.length" class="section-card">
        <text class="section-title">消费时间线</text>
        <text class="section-sub">各月购入金额分布</text>
        <!-- 单月：横向大卡展示，多月：柱状图 -->
        <view v-if="monthlyStats.length === 1" class="timeline-single">
          <view class="tl-single-row">
            <text class="tl-single-month">{{ monthlyStats[0].fullLabel }}</text>
            <text class="tl-single-amount">¥{{ formatPrice(monthlyStats[0].amount) }}</text>
          </view>
          <text class="tl-single-hint">目前仅有 1 个月的购买记录，持续录入后可查看趋势</text>
        </view>
        <view v-else class="timeline-chart">
          <view
            v-for="item in monthlyStats"
            :key="item.label"
            class="timeline-col"
          >
            <text class="tl-amount" v-if="item.isMax">¥{{ formatPrice(item.amount) }}</text>
            <text class="tl-amount tl-amount-hidden" v-else> </text>
            <view class="tl-bar-wrap">
              <view
                class="tl-bar"
                :style="{ height: item.pct + '%', background: item.isMax ? '#3A5A40' : '#A3B18A' }"
              ></view>
            </view>
            <text class="tl-label">{{ item.label }}</text>
          </view>
        </view>
        <view v-if="monthlyStats.length > 1" class="timeline-summary">
          <view class="tl-summary-item">
            <text class="tl-s-val">{{ peakMonth }}</text>
            <text class="tl-s-label">消费最多的月份</text>
          </view>
          <view class="tl-summary-item">
            <text class="tl-s-val">¥{{ formatPrice(avgMonthlySpend) }}</text>
            <text class="tl-s-label">月均消费</text>
          </view>
        </view>
      </view>

      <!-- ══ 三、品类烧钱排行（不同于数量分布）══ -->
      <view v-if="categoryValueStats.length" class="section-card">
        <text class="section-title">品类投入排行</text>
        <text class="section-sub">按购入金额，而不是数量</text>
        <view class="category-list">
          <view
            v-for="(item, idx) in categoryValueStats"
            :key="item.label"
            class="cat-row"
          >
            <view class="cat-name-wrap">
              <text class="cat-rank">{{ idx + 1 }}</text>
              <text class="cat-name">{{ item.label }}</text>
            </view>
            <view class="cat-bar-wrap">
              <view
                class="cat-bar"
                :style="{ width: item.pct + '%', background: catColors[idx % catColors.length] }"
              ></view>
            </view>
            <text class="cat-val">¥{{ formatPrice(item.amount) }}</text>
          </view>
        </view>
      </view>

      <!-- ══ 四、待替换清单（唯一视角）══ -->
      <view v-if="hasLifespanData" class="section-card">
        <view class="section-header-row">
          <view>
            <text class="section-title">该换了</text>
            <text class="section-sub">寿命耗尽或剩余价值不足10%</text>
          </view>
          <view v-if="replaceCandidates.length" class="replace-badge">
            <text class="replace-badge-num">{{ replaceCandidates.length }}</text>
          </view>
        </view>
        <view v-if="replaceCandidates.length" class="replace-list">
          <view
            v-for="item in replaceCandidates"
            :key="item.asset.id"
            class="replace-item"
            @tap="goDetail(item.asset.id)"
          >
            <view class="replace-info">
              <text class="replace-name">{{ item.asset.name }}</text>
              <text class="replace-reason">{{ item.reason }}</text>
            </view>
            <view class="replace-tag" :class="item.tagClass">
              <text class="replace-tag-text">{{ item.tag }}</text>
            </view>
          </view>
        </view>
        <view v-else class="replace-empty">
          <view class="replace-empty-dot"></view>
          <text class="replace-empty-text">暂无需要更换的物品，状态良好</text>
        </view>
      </view>

      <!-- ══ 五、CPD 效率：最值 vs 最贵 对比（增强版）══ -->
      <view v-if="topCpdAssets.length" class="section-card">
        <text class="section-title">日均成本最低</text>
        <text class="section-sub">用得越久越值，买得最值的物品</text>
        <view class="top-list">
          <view
            v-for="(item, idx) in topCpdAssets"
            :key="item.asset.id"
            class="top-item"
            @tap="goDetail(item.asset.id)"
          >
            <view class="top-rank" :class="{ 'top-rank-gold': idx === 0, 'top-rank-silver': idx === 1, 'top-rank-bronze': idx === 2 }">
              <text class="top-rank-num">{{ idx + 1 }}</text>
            </view>
            <view class="top-info">
              <text class="top-name">{{ item.asset.name }}</text>
              <text class="top-sub">已用 {{ item.heldDays }} 天{{ item.roiPct >= 1 ? ` · 已回本 ${item.roiPct}%` : '' }}</text>
            </view>
            <view class="top-cpd-wrap">
              <text class="top-cpd">¥{{ formatCpd(item.cpd) }}</text>
              <text class="top-cpd-unit">/天</text>
            </view>
          </view>
        </view>
      </view>

      <!-- ══ 六、资产健康度（保留但放后面）══ -->
      <view class="section-card">
        <text class="section-title">资产健康度</text>
        <view class="health-body">
          <view class="ring-wrap">
            <view class="ring" :style="ringStyle">
              <view class="ring-center">
                <text class="ring-pct">{{ healthPct }}%</text>
                <text class="ring-sub">健康</text>
              </view>
            </view>
          </view>
          <view class="legend-list">
            <view v-for="item in healthLegend" :key="item.label" class="legend-item">
              <view class="legend-dot" :style="{ background: item.color }"></view>
              <text class="legend-label">{{ item.label }}</text>
              <text class="legend-val">{{ item.count }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-safe" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '../../stores/useAuthStore'
import RiIcon from '../../components/ui/RiIcon.vue'
import { useAssetStore } from '../../stores/useAssetStore'
import { calcCPD, calcResidualValue, calcHeldDays, calcConsumedPercent } from '../../utils/cpd'

const authStore = useAuthStore()
const assetStore = useAssetStore()
const statusBarHeight = ref(0)
const scrollHeight = ref(0)

onMounted(() => {
  const info = uni.getWindowInfo()
  statusBarHeight.value = info.statusBarHeight ?? 0
  const headerPx = 80
  scrollHeight.value = info.windowHeight - (info.statusBarHeight ?? 0) - headerPx
})
onShow(() => {
  if (authStore.isLoggedIn && assetStore.assets.length === 0) {
    assetStore.fetchAssets()
  }
})

function goBack() { uni.navigateBack() }
function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/asset-detail/index?id=${id}` })
}

// ══ 一、资产财务总览 ══
const priceAssets = computed(() =>
  assetStore.assets.filter(a => a.purchase_price != null && a.purchase_price > 0)
)
const priceAssetCount = computed(() => priceAssets.value.length)

const totalInvested = computed(() =>
  priceAssets.value.reduce((sum, a) => sum + (a.purchase_price ?? 0), 0)
)

const totalResidual = computed(() =>
  priceAssets.value
    .filter(a => a.preset_lifespan_days && a.preset_lifespan_days > 0 && a.purchase_date)
    .reduce((sum, a) => {
      const heldDays = calcHeldDays(a.purchase_date!)
      const cpd = calcCPD(a.purchase_price!, a.preset_lifespan_days!)
      return sum + calcResidualValue(a.purchase_price!, cpd, heldDays)
    }, 0)
)

const totalDepreciated = computed(() =>
  Math.max(0, totalInvested.value - totalResidual.value)
)

const depreciationRatePct = computed(() => {
  if (!totalInvested.value) return 0
  const raw = (totalDepreciated.value / totalInvested.value) * 100
  // 有折旧但不足1%时，显示0.x%而不是直接四舍五入到0
  if (raw > 0 && raw < 1) return parseFloat(raw.toFixed(1))
  return Math.min(100, Math.round(raw))
})

// 折旧率展示文字：< 1% 时显示精确小数
const depreciationRateDisplay = computed(() => {
  const r = depreciationRatePct.value
  if (r === 0) return '0%'
  if (r < 1) return `${r}%`
  return `${r}%`
})

// ══ 二、消费时间线 ══
const monthlyStats = computed(() => {
  const map: Record<string, number> = {}
  priceAssets.value.forEach(a => {
    if (!a.purchase_date) return
    const d = new Date(a.purchase_date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    map[key] = (map[key] || 0) + (a.purchase_price ?? 0)
  })
  if (!Object.keys(map).length) return []

  const sorted = Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]))
  // 只取最近 12 个月
  const recent = sorted.slice(-12)
  const maxAmt = Math.max(...recent.map(e => e[1]))
  return recent.map(([key, amount]) => {
    const [year, month] = key.split('-')
    return {
      label: `${month}月`,
      fullLabel: `${year}年${month}月`,
      amount,
      pct: Math.round((amount / maxAmt) * 100),
      isMax: amount === maxAmt,
    }
  })
})

const peakMonth = computed(() => {
  const peak = monthlyStats.value.find(m => m.isMax)
  return peak ? peak.fullLabel : '-'
})

const avgMonthlySpend = computed(() => {
  if (!monthlyStats.value.length) return 0
  const total = monthlyStats.value.reduce((s, m) => s + m.amount, 0)
  return total / monthlyStats.value.length
})

// ══ 三、品类投入金额排行 ══
const catColors = ['#3A5A40', '#588157', '#A3B18A', '#C4D5B5', '#DAD7CD']

const categoryValueStats = computed(() => {
  const map: Record<string, number> = {}
  priceAssets.value.forEach(a => {
    const key = a.category?.trim() || '未分类'
    map[key] = (map[key] || 0) + (a.purchase_price ?? 0)
  })
  const entries = Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const maxAmt = entries[0]?.[1] || 1
  return entries.map(([label, amount]) => ({
    label,
    amount,
    pct: Math.round((amount / maxAmt) * 100),
  }))
})

// ══ 四、待替换清单 ══
// 有设置寿命的物品才展示此板块（有数据才有意义）
const hasLifespanData = computed(() =>
  assetStore.assets.some(a => a.preset_lifespan_days && a.preset_lifespan_days > 0 && a.purchase_date)
)

const replaceCandidates = computed(() => {
  const result: Array<{
    asset: typeof assetStore.assets[0]
    reason: string
    tag: string
    tagClass: string
  }> = []

  assetStore.assets.forEach(a => {
    if (a.status === 'sold' || a.status === 'scrapped') return
    if (!a.purchase_price || !a.preset_lifespan_days || !a.purchase_date) return

    const heldDays = calcHeldDays(a.purchase_date)
    const consumed = calcConsumedPercent(heldDays, a.preset_lifespan_days)
    const cpd = calcCPD(a.purchase_price, a.preset_lifespan_days)
    const residual = calcResidualValue(a.purchase_price, cpd, heldDays)
    const residualPct = a.purchase_price > 0 ? (residual / a.purchase_price) * 100 : 100

    if (consumed >= 100) {
      result.push({
        asset: a,
        reason: `已用 ${heldDays} 天，超出预设寿命`,
        tag: '寿命耗尽',
        tagClass: 'tag-danger',
      })
    } else if (residualPct < 10 && residualPct >= 0) {
      result.push({
        asset: a,
        reason: `剩余价值仅 ¥${formatPrice(residual)}（${Math.round(residualPct)}%）`,
        tag: '接近报废',
        tagClass: 'tag-warn',
      })
    }
  })

  return result.slice(0, 8)
})

// ══ 五、CPD 效率（增强：加回本率）══
const topCpdAssets = computed(() => {
  return assetStore.assets
    .filter(a => a.purchase_price && a.purchase_price > 0 && a.preset_lifespan_days && a.preset_lifespan_days > 0 && a.purchase_date)
    .map(a => {
      const heldDays = calcHeldDays(a.purchase_date!)
      const cpd = calcCPD(a.purchase_price!, a.preset_lifespan_days!)
      const consumed = calcConsumedPercent(heldDays, a.preset_lifespan_days!)
      return { asset: a, cpd, heldDays, roiPct: consumed }
    })
    .filter(item => item.heldDays > 0)
    .sort((a, b) => a.cpd - b.cpd)
    .slice(0, 5)
})

// ══ 六、健康度 ══
const healthStats = computed(() => {
  let active = 0, expiringSoon = 0, expired = 0, idle = 0
  const now = new Date().setHours(0, 0, 0, 0)
  assetStore.assets.forEach(a => {
    if (a.status === 'sold' || a.status === 'scrapped') { idle++; return }
    if (a.expiry_date) {
      const days = Math.ceil((new Date(a.expiry_date).getTime() - now) / 86400000)
      if (days <= 0) { expired++; return }
      if (days <= 30) { expiringSoon++; return }
    }
    active++
  })
  return { active, expiringSoon, expired, idle }
})

const healthPct = computed(() => {
  const total = assetStore.assets.length
  if (!total) return 100
  return Math.round((healthStats.value.active / total) * 100)
})

const ringStyle = computed(() => {
  const { active, expiringSoon, expired } = healthStats.value
  const total = assetStore.assets.length || 1
  const a1 = Math.round((active / total) * 360)
  const a2 = Math.round(((active + expiringSoon) / total) * 360)
  const a3 = Math.round(((active + expiringSoon + expired) / total) * 360)
  return {
    background: `conic-gradient(#4CAF7D 0deg ${a1}deg, #F5A623 ${a1}deg ${a2}deg, #E05D5D ${a2}deg ${a3}deg, #D4D0C8 ${a3}deg 360deg)`
  }
})

const healthLegend = computed(() => [
  { label: '正常', count: healthStats.value.active, color: '#4CAF7D' },
  { label: '即将到期', count: healthStats.value.expiringSoon, color: '#F5A623' },
  { label: '已过期', count: healthStats.value.expired, color: '#E05D5D' },
  { label: '闲置/处理', count: healthStats.value.idle, color: '#D4D0C8' },
])

// ══ 格式化 ══
function formatPrice(val: number): string {
  if (val >= 10000) return (val / 10000).toFixed(1).replace(/\.0$/, '') + '万'
  if (val >= 1000) return Math.round(val).toString()
  if (val < 0.01) return '0'
  return val % 1 === 0 ? val.toString() : val.toFixed(1)
}

function formatCpd(val: number): string {
  if (val === 0) return '0'
  if (val < 0.1) return val.toFixed(2)
  if (val < 10) return val.toFixed(1)
  return val.toFixed(0)
}
</script>

<style lang="scss" scoped>
.stats-page {
  min-height: 100vh;
  background: $color-bg-base;
  display: flex;
  flex-direction: column;
}

/* ── 页头 ── */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12rpx $spacing-page 16rpx;
}

.header-back {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
  &:active { background: rgba(0,0,0,0.05); }
}

.page-title {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-text-primary;
}

.header-placeholder { width: 64rpx; }

.content { flex: 1; }

/* ══ 一、资产财务总览卡 ══ */
.finance-card {
  margin: 8rpx $spacing-page 0;
  background: linear-gradient(145deg, #2d4a32 0%, #3A5A40 100%);
  border-radius: $radius-card;
  padding: 36rpx 32rpx 28rpx;
  box-shadow: 0 8rpx 32rpx rgba(58,90,64,0.22);
}

.fc-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 28rpx;
}

.fc-title {
  font-size: 28rpx;
  font-weight: 700;
  color: rgba(255,255,255,0.95);
  display: block;
  margin-bottom: 6rpx;
}

.fc-sub {
  font-size: 20rpx;
  color: rgba(255,255,255,0.45);
  display: block;
}

.fc-depreciation-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(255,255,255,0.1);
  border-radius: 16rpx;
  padding: 12rpx 20rpx;
  min-width: 80rpx;
}

.fc-dep-num {
  font-size: 30rpx;
  font-weight: 700;
  color: #FF9F6B;
  line-height: 1;
}

.fc-dep-label {
  font-size: 18rpx;
  color: rgba(255,255,255,0.5);
  margin-top: 4rpx;
}

.fc-nums {
  display: flex;
  align-items: center;
  margin-bottom: 24rpx;
}

.fc-num-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}

.fc-divider {
  width: 1rpx;
  height: 48rpx;
  background: rgba(255,255,255,0.15);
  flex-shrink: 0;
}

.fc-num {
  font-size: 32rpx;
  font-weight: 700;
  color: rgba(255,255,255,0.95);
  line-height: 1;
}

.fc-num-red { color: #FF9F6B; }
.fc-num-green { color: #7DDDAA; }

.fc-num-label {
  font-size: 18rpx;
  color: rgba(255,255,255,0.45);
}

.fc-bar-wrap {
  height: 8rpx;
  background: rgba(255,255,255,0.15);
  border-radius: 6rpx;
  overflow: hidden;
  margin-bottom: 10rpx;
}

.fc-bar-dep {
  height: 100%;
  background: linear-gradient(90deg, #FF9F6B, #FF7043);
  border-radius: 6rpx;
  min-width: 4rpx;
}

/* ══ 通用区块卡片 ══ */
.section-card {
  margin: $spacing-md $spacing-page 0;
  background: $color-bg-card;
  border-radius: $radius-card;
  padding: $spacing-lg;
  box-shadow: 0 2rpx 12rpx rgba(44,44,44,0.04);
}

.section-header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 4rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: $color-text-primary;
  display: block;
  margin-bottom: 4rpx;
}

.section-sub {
  font-size: 22rpx;
  color: $color-text-secondary;
  display: block;
  margin-bottom: 20rpx;
}

/* ══ 二、消费时间线 ══ */
/* 单月展示 */
.timeline-single {
  padding: 8rpx 0 4rpx;
}

.tl-single-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.tl-single-month {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.tl-single-amount {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-forest;
}

.tl-single-hint {
  font-size: 22rpx;
  color: $color-text-hint;
  line-height: 1.5;
}

.timeline-chart {
  display: flex;
  align-items: flex-end;
  gap: 8rpx;
  height: 160rpx;
  padding-bottom: 4rpx;
}

.timeline-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.tl-amount {
  font-size: 18rpx;
  font-weight: 600;
  color: $color-forest;
  line-height: 1;
  margin-bottom: 4rpx;
  white-space: nowrap;
}

.tl-amount-hidden {
  color: transparent;
}

.tl-bar-wrap {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  padding: 0 2rpx;
}

.tl-bar {
  width: 100%;
  border-radius: 4rpx 4rpx 0 0;
  min-height: 4rpx;
}

.tl-label {
  font-size: 18rpx;
  color: $color-text-hint;
  margin-top: 6rpx;
  white-space: nowrap;
}

.timeline-summary {
  display: flex;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid rgba(218,215,205,0.6);
  gap: 0;
}

.tl-summary-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
}

.tl-s-val {
  font-size: 26rpx;
  font-weight: 700;
  color: $color-text-primary;
}

.tl-s-label {
  font-size: 20rpx;
  color: $color-text-secondary;
}

/* ══ 三、品类投入排行 ══ */
.category-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.cat-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.cat-name-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
  width: 130rpx;
  flex-shrink: 0;
}

.cat-rank {
  font-size: 20rpx;
  font-weight: 700;
  color: $color-text-hint;
  width: 24rpx;
  text-align: center;
}

.cat-name {
  font-size: 24rpx;
  color: $color-text-primary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.cat-bar-wrap {
  flex: 1;
  height: 12rpx;
  background: rgba(0,0,0,0.06);
  border-radius: 8rpx;
  overflow: hidden;
}

.cat-bar {
  height: 100%;
  border-radius: 8rpx;
}

.cat-val {
  font-size: 22rpx;
  font-weight: 600;
  color: $color-text-primary;
  width: 80rpx;
  text-align: right;
  flex-shrink: 0;
}

/* ══ 四、待替换清单 ══ */
.replace-badge {
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  background: rgba(224,93,93,0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.replace-badge-num {
  font-size: 24rpx;
  font-weight: 700;
  color: #E05D5D;
}

.replace-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.replace-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 16rpx 0;
  border-bottom: 1rpx solid rgba(218,215,205,0.5);
  &:last-child { border-bottom: none; }
  &:active { opacity: 0.7; }
}

.replace-info {
  flex: 1;
  overflow: hidden;
}

.replace-name {
  font-size: 26rpx;
  font-weight: 600;
  color: $color-text-primary;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 4rpx;
}

.replace-reason {
  font-size: 20rpx;
  color: $color-text-hint;
  display: block;
}

.replace-tag {
  flex-shrink: 0;
  padding: 4rpx 14rpx;
  border-radius: 20rpx;
  height: 36rpx;
  display: flex;
  align-items: center;

  &.tag-danger {
    background: rgba(224,93,93,0.10);
  }
  &.tag-warn {
    background: rgba(245,166,35,0.10);
  }
}

.replace-tag-text {
  font-size: 20rpx;
  font-weight: 600;

  .tag-danger & { color: #E05D5D; }
  .tag-warn & { color: #F5A623; }
}

.replace-empty {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 16rpx 0 4rpx;
}

.replace-empty-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #4CAF7D;
  flex-shrink: 0;
}

.replace-empty-text {
  font-size: 24rpx;
  color: $color-text-secondary;
}

/* ══ 五、CPD Top 列表 ══ */
.top-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.top-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 0;
  border-bottom: 1rpx solid rgba(218,215,205,0.5);
  &:last-child { border-bottom: none; }
  &:active { opacity: 0.7; }
}

.top-rank {
  width: 44rpx;
  height: 44rpx;
  border-radius: 12rpx;
  background: rgba(0,0,0,0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.top-rank-gold { background: rgba(196,164,109,0.2); }
  &.top-rank-silver { background: rgba(180,180,180,0.2); }
  &.top-rank-bronze { background: rgba(180,120,80,0.15); }
}

.top-rank-num {
  font-size: 22rpx;
  font-weight: 700;
  color: $color-text-secondary;

  .top-rank-gold & { color: #A8855A; }
  .top-rank-silver & { color: #888; }
  .top-rank-bronze & { color: #9B6A42; }
}

.top-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  overflow: hidden;
}

.top-name {
  font-size: 26rpx;
  font-weight: 600;
  color: $color-text-primary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-sub {
  font-size: 20rpx;
  color: $color-text-hint;
}

.top-cpd-wrap {
  display: flex;
  align-items: baseline;
  gap: 2rpx;
  flex-shrink: 0;
}

.top-cpd {
  font-size: 30rpx;
  font-weight: 700;
  color: $color-forest;
}

.top-cpd-unit {
  font-size: 20rpx;
  color: $color-text-hint;
}

/* ══ 六、健康度 ══ */
.health-body {
  display: flex;
  align-items: center;
  gap: 32rpx;
  margin-top: 20rpx;
}

.ring-wrap { flex-shrink: 0; }

.ring {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;

  &::after {
    content: '';
    position: absolute;
    width: 110rpx;
    height: 110rpx;
    border-radius: 50%;
    background: $color-bg-card;
  }
}

.ring-center {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-pct {
  font-size: 30rpx;
  font-weight: 700;
  color: $color-text-primary;
  line-height: 1.1;
}

.ring-sub {
  font-size: 18rpx;
  color: $color-text-secondary;
}

.legend-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.legend-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-label {
  flex: 1;
  font-size: 24rpx;
  color: $color-text-secondary;
}

.legend-val {
  font-size: 26rpx;
  font-weight: 600;
  color: $color-text-primary;
  min-width: 40rpx;
  text-align: right;
}

/* ── 空态 ── */
.empty-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  padding: 120rpx $spacing-page;
}

.empty-icon { font-size: 80rpx; }

.empty-text {
  font-size: $font-body;
  color: $color-text-secondary;
}

.bottom-safe {
  height: calc(80rpx + env(safe-area-inset-bottom));
}
</style>
