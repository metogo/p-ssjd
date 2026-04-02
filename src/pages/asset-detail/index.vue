<template>
  <view class="detail-page">
    <view v-if="loading" class="skeleton-full" />

    <view v-else-if="!asset" class="not-found">
      <text>资产不存在或已删除</text>
    </view>

    <template v-else>

      <!-- ══ Hero 区 ══ -->
      <view class="hero-section" :style="{ background: heroBg }">
        <view class="hero-top-row">
          <!-- 封面图 -->
          <view class="hero-image-wrap">
            <image
              v-if="asset.image_url"
              :src="asset.image_url"
              class="hero-img"
              mode="aspectFit"
            />
            <view v-else class="hero-placeholder">
              <view class="hero-placeholder-icon">
                <view class="hpi-lens"></view>
              </view>
            </view>
          </view>
          <!-- 右侧信息 -->
          <view class="hero-info">
            <!-- 徽章行 -->
            <view class="hero-badges">
              <view class="hero-status-badge" :class="'status-' + (asset.status ?? 'active')">
                <text class="hero-status-text">{{ statusLabel }}</text>
              </view>
              <view v-if="expiryInfo" class="hero-expiry-badge" :style="{ backgroundColor: expiryAccentColor + '22', borderColor: expiryAccentColor + '55' }">
                <text class="hero-expiry-text" :style="{ color: expiryAccentColor }">
                  {{ expiryInfo.daysRemaining < 0 ? '已过期 ' + Math.abs(expiryInfo.daysRemaining) + ' 天' : expiryInfo.daysRemaining === 0 ? '今天到期' : expiryInfo.daysRemaining + ' 天后到期' }}
                </text>
              </view>
            </view>
            <!-- 名称：用 view 确保换行 -->
            <view class="hero-name">{{ asset.name }}</view>
            <!-- 元数据 -->
            <view class="hero-meta-row">
              <text v-if="asset.category" class="hero-meta-text">{{ asset.category }}</text>
              <text v-if="asset.category && asset.purchase_date" class="hero-meta-dot">·</text>
              <text v-if="asset.purchase_date" class="hero-meta-text">{{ purchaseDateDisplay }} 购入</text>
              <!-- 无购入日期时显示录入时间 -->
              <text v-if="!asset.purchase_date && createdAtDisplay" class="hero-meta-text">{{ createdAtDisplay }} 录入</text>
            </view>
          </view>
        </view>
      </view>

      <!-- ══ 内容区 ══ -->
      <view class="content-body">

        <!-- ── 核心指标三栏 ── -->
        <view v-if="hasPriceData" class="metrics-card">
          <view class="metric-item">
            <text class="metric-val">¥{{ priceDisplay }}</text>
            <text class="metric-label">购入价格</text>
          </view>
          <view class="metric-divider"></view>
          <view class="metric-item metric-item-center">
            <text class="metric-val metric-val-green">¥{{ cpdDisplay }}</text>
            <text class="metric-label">日均成本/天</text>
          </view>
          <view class="metric-divider"></view>
          <view class="metric-item metric-item-right">
            <text class="metric-val">{{ info.heldDays }}</text>
            <text class="metric-label">已持有天</text>
          </view>
        </view>

        <!-- ── 资产档案 ── -->
        <view class="section-card">
          <text class="section-title">资产档案</text>
          <view class="archive-list">
            <view v-if="asset.category" class="archive-row">
              <text class="archive-key">分类</text>
              <text class="archive-val">{{ asset.category }}</text>
            </view>
            <!-- 无价格指标卡时才在档案区展示购入价格，避免重复 -->
            <view v-if="asset.purchase_price && !hasPriceData" class="archive-row">
              <text class="archive-key">购入价格</text>
              <text class="archive-val">¥{{ priceDisplay }}</text>
            </view>
            <view v-if="asset.purchase_date" class="archive-row">
              <text class="archive-key">购入日期</text>
              <text class="archive-val">{{ purchaseDateFullDisplay }}</text>
            </view>
            <view v-if="asset.preset_lifespan_days" class="archive-row">
              <text class="archive-key">预计使用年限</text>
              <text class="archive-val">{{ lifespanDisplay }}</text>
            </view>
            <view v-if="asset.expiry_date" class="archive-row">
              <text class="archive-key">到期日期</text>
              <text class="archive-val" :style="{ color: expiryAccentColor }">{{ expiryDateFullDisplay }}</text>
            </view>
            <view v-if="asset.expiry_remind_days" class="archive-row">
              <text class="archive-key">提前提醒</text>
              <text class="archive-val">{{ asset.expiry_remind_days }} 天前</text>
            </view>
            <view class="archive-row">
              <text class="archive-key">录入时间</text>
              <text class="archive-val">{{ createdAtDisplay }}</text>
            </view>
          </view>
        </view>

        <!-- ── 使用进度（有价格+寿命时） ── -->
        <view v-if="hasPriceData" class="section-card">
          <view class="section-header">
            <text class="section-title">使用进度</text>
            <text class="section-badge" :style="{ color: progressColor }">{{ info.consumedPercent.toFixed(0) }}%</text>
          </view>
          <!-- 渐变进度条 -->
          <view class="progress-track">
            <view class="progress-fill-gradient" :style="{ width: progressWidth + '%', background: progressGradient }"></view>
          </view>
          <view class="progress-endpoints">
            <text class="progress-ep-text">{{ purchaseDateDisplay }}</text>
            <text class="progress-ep-text">{{ estimatedEndDisplay }}</text>
          </view>
          <view class="progress-chips">
            <view class="p-chip">
              <text class="p-chip-num">{{ info.heldDays }}</text>
              <text class="p-chip-unit">天已用</text>
            </view>
            <view class="p-chip-sep"></view>
            <view class="p-chip">
              <text class="p-chip-num">{{ remainDays }}</text>
              <text class="p-chip-unit">天剩余</text>
            </view>
            <view class="p-chip-sep"></view>
            <view class="p-chip">
              <text class="p-chip-num residual-val">¥{{ Math.round(info.residualValue) }}</text>
              <text class="p-chip-unit">剩余价值</text>
            </view>
          </view>
        </view>

        <!-- ── 有效期进度（有到期日期时） ── -->
        <view v-if="expiryInfo" class="section-card">
          <view class="section-header">
            <text class="section-title">有效期</text>
            <text class="section-badge" :style="{ color: expiryAccentColor }">
              {{ expiryInfo.consumedPercent === 0 ? '刚开始' : expiryInfo.consumedPercent + '%' }}
            </text>
          </view>
          <view class="progress-track">
            <view class="progress-fill-gradient" :style="{ width: Math.min(expiryInfo.consumedPercent, 100) + '%', background: expiryGradient }"></view>
          </view>
          <view class="progress-endpoints">
            <text class="progress-ep-text">{{ expiryStartDisplay }}</text>
            <text class="progress-ep-text" :style="{ color: expiryAccentColor }">{{ expiryDateFullDisplay }}</text>
          </view>
          <view class="progress-chips">
            <view class="p-chip">
              <text class="p-chip-num">{{ expiryInfo.totalDays - Math.max(expiryInfo.daysRemaining, 0) }}</text>
              <text class="p-chip-unit">天已过</text>
            </view>
            <view class="p-chip-sep"></view>
            <view class="p-chip">
              <text class="p-chip-num" :style="{ color: expiryAccentColor }">{{ Math.max(expiryInfo.daysRemaining, 0) }}</text>
              <text class="p-chip-unit">天剩余</text>
            </view>
          </view>
        </view>

        <!-- ── 日均成本趋势图 ── -->
        <view v-if="hasPriceData" class="section-card chart-section">
          <view class="section-header">
            <text class="section-title">成本曲线</text>
            <text class="section-hint">持有越久，日均越低</text>
          </view>
          <canvas
            canvas-id="costChart"
            class="chart-canvas"
            @touchstart="onChartTouch"
            @touchmove.prevent="onChartTouch"
            @touchend="onChartTouchEnd"
          />
        </view>

        <!-- ── 状态切换 ── -->
        <view v-if="hasPriceData" class="section-card">
          <text class="section-title" style="margin-bottom: 20rpx; display: block;">当前状态</text>
          <view class="seg-ctrl">
            <view
              v-for="opt in statusOptions"
              :key="opt.value"
              class="seg-item"
              :class="{ active: asset.status === opt.value }"
              @tap="changeStatus(opt.value)"
            >
              <text class="seg-text">{{ opt.label }}</text>
            </view>
          </view>
        </view>

        <!-- ── 出售记录 ── -->
        <view v-if="asset.status === 'sold' && asset.sale_price" class="section-card">
          <text class="section-title" style="margin-bottom: 16rpx; display: block;">出售记录</text>
          <view class="sale-row">
            <text class="sale-label">出售金额</text>
            <text class="sale-value">¥{{ formatThousands(asset.sale_price) }}</text>
          </view>
          <view class="sale-row">
            <text class="sale-label">实际使用成本</text>
            <text class="sale-value cost">¥{{ usedCost }}</text>
          </view>
        </view>

        <!-- ── 维护记录（家庭功能开放前暂时隐藏） ── -->
        <view v-if="false" class="maintain-section">
        </view>

        <!-- ── 底部操作 ── -->
        <view class="action-row">
          <button class="action-btn btn-edit" @tap="goEdit">编辑</button>
          <button class="action-btn btn-delete" @tap="handleDelete">删除</button>
        </view>

      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, getCurrentInstance } from 'vue'
import { onLoad, onShow, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { useAssetStore } from '../../stores/useAssetStore'
import { assetsApi } from '../../api/assets'
import { maintenanceApi } from '../../api/maintenance'
import { useAuthStore } from '../../stores/useAuthStore'
import type { Asset, MaintenanceRecord } from '../../types/database.types'
import type { AssetCPDInfo, AssetExpiryInfo, AssetStatus } from '../../types/app'
import type { UpdateAssetInput } from '../../types/api'
import dayjs from 'dayjs'

const instance = getCurrentInstance()
const assetStore = useAssetStore()
const authStore = useAuthStore()
const loading = ref(true)
const asset = ref<Asset | null>(null)
const info = ref<AssetCPDInfo>({ cpd: 0, residualValue: 0, consumedPercent: 0, heldDays: 0 })
const expiryInfo = ref<AssetExpiryInfo | null>(null)
const assetId = ref('')
const maintenanceRecords = ref<MaintenanceRecord[]>([])
const maintenanceLoading = ref(false)

const statusOptions: { value: AssetStatus; label: string }[] = [
  { value: 'active', label: '在用' },
  { value: 'idle', label: '闲置' },
  { value: 'scrapped', label: '报废' },
  { value: 'sold', label: '已售' },
]

let isFirstShow = true

onLoad(async (options) => {
  const id = decodeURIComponent(options?.id ?? '')
  assetId.value = id
  if (!id) {
    uni.showToast({ title: '资产不存在', icon: 'none' })
    uni.navigateBack()
    return
  }
  await loadAsset(id)
})

onShow(async () => {
  if (isFirstShow) { isFirstShow = false; return }
  if (assetId.value) await loadAsset(assetId.value)
})

async function loadAsset(id: string) {
  let found: Asset | undefined = assetStore.assets.find(a => a.id === id)
  if (!found) {
    try { found = await assetsApi.getById(id) } catch { loading.value = false; return }
  }
  asset.value = found ?? null
  if (found) {
    info.value = assetStore.getCPDInfo(found)
    expiryInfo.value = assetStore.getExpiryInfo(found)
  }
  loading.value = false
  if (found && hasPriceData.value) {
    await nextTick()
    setTimeout(() => drawCostChart(), 300)
  }
  // 加载维护记录（不阻塞主流程）
  if (found) loadMaintenanceRecords(id)
}

const hasPriceData = computed(() => {
  if (!asset.value) return false
  return asset.value.purchase_price != null && asset.value.purchase_price > 0
    && asset.value.preset_lifespan_days != null && asset.value.preset_lifespan_days > 0
    && !!asset.value.purchase_date
})

// Hero 渐变背景
const heroBg = computed(() => {
  if (expiryInfo.value && !hasPriceData.value) {
    const u = expiryInfo.value.urgency
    if (u === 'expired') return 'linear-gradient(160deg,#C97C6D22 0%,#F0EBEA 100%)'
    if (u === 'danger')  return 'linear-gradient(160deg,#D4956A22 0%,#F0EDEA 100%)'
    if (u === 'warning') return 'linear-gradient(160deg,#C9B96D22 0%,#F0EEEA 100%)'
    return 'linear-gradient(160deg,#A3B18A22 0%,#EDF0EA 100%)'
  }
  return 'linear-gradient(160deg,#3A5A4018 0%,#EDF0EA 100%)'
})

// 状态标签
const STATUS_LABEL: Record<string, string> = { active: '在用', idle: '闲置', scrapped: '报废', sold: '已售' }
const statusLabel = computed(() => STATUS_LABEL[asset.value?.status ?? 'active'] ?? '在用')

// 购入日期（完整）
const purchaseDateFullDisplay = computed(() =>
  asset.value?.purchase_date ? dayjs(asset.value.purchase_date).format('YYYY年M月D日') : ''
)

// 到期日期（完整）
const expiryDateFullDisplay = computed(() =>
  asset.value?.expiry_date ? dayjs(asset.value.expiry_date).format('YYYY年M月D日') : ''
)

// 有效期起始（purchase_date 或 created_at）
const expiryStartDisplay = computed(() => {
  const d = asset.value?.purchase_date ?? asset.value?.created_at
  return d ? dayjs(d).format('YYYY年M月D日') : ''
})

// 录入时间
const createdAtDisplay = computed(() =>
  asset.value?.created_at ? dayjs(asset.value.created_at).format('YYYY年M月D日') : ''
)

// 使用年限展示
const lifespanDisplay = computed(() => {
  const d = asset.value?.preset_lifespan_days
  if (!d) return ''
  if (d >= 365) {
    const y = (d / 365).toFixed(1).replace(/\.0$/, '')
    return `${y} 年（${d} 天）`
  }
  return `${d} 天`
})

// 预计报废日
const estimatedEndDisplay = computed(() => {
  if (!asset.value?.purchase_date || !asset.value.preset_lifespan_days) return ''
  return dayjs(asset.value.purchase_date).add(asset.value.preset_lifespan_days, 'day').format('YYYY年M月')
})

// 使用进度渐变色
const progressGradient = computed(() => {
  const pct = info.value.consumedPercent
  if (pct < 40) return 'linear-gradient(90deg,#A3B18A,#588157)'
  if (pct < 75) return 'linear-gradient(90deg,#588157,#3A5A40)'
  return 'linear-gradient(90deg,#3A5A40,#344E3F)'
})

// 有效期进度渐变色
const expiryGradient = computed(() => {
  const u = expiryInfo.value?.urgency
  if (u === 'expired') return 'linear-gradient(90deg,#C97C6D,#B05A4E)'
  if (u === 'danger')  return 'linear-gradient(90deg,#D4956A,#C07040)'
  if (u === 'warning') return 'linear-gradient(90deg,#C9B96D,#B09030)'
  return 'linear-gradient(90deg,#A3B18A,#588157)'
})

const coverBg = computed(() => {
  if (expiryInfo.value && !hasPriceData.value) {
    const u = expiryInfo.value.urgency
    if (u === 'expired') return '#DFD5D5'
    if (u === 'danger') return '#DFD8D5'
    if (u === 'warning') return '#DFE0D5'
    return '#E8E5DF'
  }
  const pct = info.value.consumedPercent
  if (pct < 30) return '#E8E5DF'
  if (pct < 60) return '#D5DBCF'
  if (pct < 85) return '#C1D0B5'
  return '#AEBFA3'
})

const expiryDateDisplay = computed(() => {
  if (!asset.value?.expiry_date) return ''
  return dayjs(asset.value.expiry_date).format('YYYY年M月D日')
})

const expiryAccentColor = computed(() => {
  if (!expiryInfo.value) return '#A3B18A'
  const u = expiryInfo.value.urgency
  if (u === 'expired') return '#C97C6D'
  if (u === 'danger') return '#D4956A'
  if (u === 'warning') return '#C9B96D'
  return '#A3B18A'
})

const expiryMainText = computed(() => {
  return asset.value?.expiry_type || '到期追踪'
})

const expirySubText = computed(() => {
  if (!asset.value?.expiry_date) return ''
  return dayjs(asset.value.expiry_date).format('YYYY年M月D日')
})

const expiryProgressColor = computed(() => expiryAccentColor.value)

function formatThousands(v: number): string {
  return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

const priceDisplay = computed(() => {
  return asset.value?.purchase_price ? formatThousands(asset.value.purchase_price) : '0'
})

const purchaseDateDisplay = computed(() => {
  if (!asset.value?.purchase_date) return ''
  return dayjs(asset.value.purchase_date).format('YYYY年M月')
})

const cpdDisplay = computed(() => {
  const v = info.value.cpd
  return v < 10 ? v.toFixed(2) : v.toFixed(1)
})

const progressWidth = computed(() => Math.min(info.value.consumedPercent, 100))

const progressColor = computed(() => {
  const pct = info.value.consumedPercent
  if (pct < 30)  return '#A3B18A'
  if (pct < 60)  return '#588157'
  if (pct < 85)  return '#3A5A40'
  return '#344E3F'
})

const remainDays = computed(() => {
  if (!asset.value || !asset.value.preset_lifespan_days) return 0
  return Math.max(0, asset.value.preset_lifespan_days - info.value.heldDays)
})

const usedCost = computed(() => {
  if (!asset.value?.sale_price || !asset.value.purchase_price) return '0'
  const cost = asset.value.purchase_price - asset.value.sale_price
  return cost > 0 ? cost.toFixed(2) : '0'
})

// ═══════ 日均成本图表 ═══════

const chartLayout = {
  ml: 0, cw: 0, mt: 0, ch: 0, mb: 0,
  xMax: 7, yMax: 100, held: 1, price: 0,
  rpx: 1, w: 0, h: 0,
}
let lastHighlightDay: number | undefined

function rrect(ctx: UniApp.CanvasContext, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawCostChart(highlightDay?: number) {
  if (!asset.value) return
  const a = asset.value
  const price = a.purchase_price
  const held = Math.max(info.value.heldDays, 1)
  const day = highlightDay ?? held

  const rpx = uni.getWindowInfo().windowWidth / 750
  const w = 686 * rpx
  const h = 360 * rpx

  const ml = w * 0.12
  const mr = w * 0.04
  const mt = h * 0.04
  const mb = h * 0.14
  const cw = w - ml - mr
  const ch = h - mt - mb
  const xMax = Math.max(Math.ceil(held * 1.3), 7)
  const yMax = price * 1.1

  Object.assign(chartLayout, { ml, cw, mt, ch, mb, xMax, yMax, held, price, rpx, w, h })

  const ctx = uni.createCanvasContext('costChart', instance)

  const toX = (d: number) => ml + (d - 1) / (xMax - 1) * cw
  const toY = (v: number) => mt + (1 - v / yMax) * ch

  const N = 100
  const pts: { x: number; y: number }[] = []
  for (let i = 0; i < N; i++) {
    const d = 1 + (xMax - 1) * i / (N - 1)
    pts.push({ x: toX(d), y: toY(price / d) })
  }

  // 水平网格线
  ctx.setStrokeStyle('rgba(0,0,0,0.05)')
  ctx.setLineWidth(0.5)
  const gridN = 4
  for (let i = 0; i <= gridN; i++) {
    const y = mt + ch * i / gridN
    ctx.beginPath()
    ctx.moveTo(ml, y)
    ctx.lineTo(ml + cw, y)
    ctx.stroke()
  }

  // Y 轴标签
  const fs = Math.max(9, 20 * rpx)
  ctx.setFontSize(fs)
  ctx.setFillStyle('rgba(0,0,0,0.28)')
  ctx.setTextAlign('right')
  for (let i = 0; i <= gridN; i++) {
    const val = yMax * (1 - i / gridN)
    const y = mt + ch * i / gridN
    let label: string
    if (val >= 10000) label = `${(val / 10000).toFixed(1)}万`
    else if (val >= 1000) label = formatThousands(Math.round(val))
    else label = String(Math.round(val))
    ctx.fillText(label, ml - 6 * rpx, y + fs * 0.35)
  }

  // 渐变填充
  const grd = ctx.createLinearGradient(0, mt, 0, mt + ch)
  grd.addColorStop(0, 'rgba(88, 129, 87, 0.28)')
  grd.addColorStop(0.4, 'rgba(163, 177, 138, 0.12)')
  grd.addColorStop(1, 'rgba(163, 177, 138, 0.01)')
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (const p of pts) ctx.lineTo(p.x, p.y)
  ctx.lineTo(pts[N - 1].x, mt + ch)
  ctx.lineTo(pts[0].x, mt + ch)
  ctx.closePath()
  ctx.setFillStyle(grd)
  ctx.fill()

  // 曲线
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (const p of pts) ctx.lineTo(p.x, p.y)
  ctx.setStrokeStyle('#588157')
  ctx.setLineWidth(2.5)
  ctx.setLineCap('round')
  ctx.setLineJoin('round')
  ctx.stroke()

  // 高亮日竖虚线
  const cx = toX(day)
  const cy = toY(price / day)
  ctx.setStrokeStyle('rgba(88,129,87,0.25)')
  ctx.setLineWidth(1)
  for (let y = mt; y < mt + ch; y += 6) {
    ctx.beginPath()
    ctx.moveTo(cx, y)
    ctx.lineTo(cx, Math.min(y + 3, mt + ch))
    ctx.stroke()
  }

  // 高亮数据点
  const dotR = Math.max(4.5, 10 * rpx)
  ctx.beginPath()
  ctx.arc(cx, cy, dotR + 2, 0, Math.PI * 2)
  ctx.setFillStyle('#fff')
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, cy, dotR, 0, Math.PI * 2)
  ctx.setStrokeStyle('#588157')
  ctx.setLineWidth(2.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, dotR * 0.4, 0, Math.PI * 2)
  ctx.setFillStyle('#588157')
  ctx.fill()

  // Tooltip 气泡
  const curVal = price / day
  const valStr = `¥${curVal < 10 ? curVal.toFixed(2) : curVal < 100 ? curVal.toFixed(1) : formatThousands(Math.round(curVal))}`
  const pd = dayjs(a.purchase_date)
  const targetDate = pd.add(day - 1, 'day')
  const dateStr = targetDate.format('YYYY年M月D日')
  const dayLabel = day === held ? '今天' : day === held - 1 ? '昨天' : `第${day}天`

  const ttW = Math.max(110 * rpx, 96)
  const ttH = Math.max(52 * rpx, 44)
  const ttR = 6 * rpx
  let ttX = cx - ttW / 2
  const above = cy - dotR - 8 * rpx - ttH
  const ttY = above > mt ? above : cy + dotR + 8 * rpx
  ttX = Math.max(ml, Math.min(ttX, ml + cw - ttW))

  rrect(ctx, ttX, ttY, ttW, ttH, ttR)
  ctx.setFillStyle('rgba(255,255,255,0.96)')
  ctx.fill()
  rrect(ctx, ttX, ttY, ttW, ttH, ttR)
  ctx.setStrokeStyle('rgba(0,0,0,0.08)')
  ctx.setLineWidth(0.5)
  ctx.stroke()

  const valFs = Math.max(11, 24 * rpx)
  ctx.setFontSize(valFs)
  ctx.setFillStyle('#2B3A2E')
  ctx.setTextAlign('center')
  ctx.fillText(valStr, ttX + ttW / 2, ttY + ttH * 0.36)

  const dateFs = Math.max(8, 18 * rpx)
  ctx.setFontSize(dateFs)
  ctx.setFillStyle('rgba(0,0,0,0.32)')
  ctx.fillText(`${dateStr}  ${dayLabel}`, ttX + ttW / 2, ttY + ttH * 0.72)

  // X 轴日期标签
  const xLabelY = mt + ch + mb * 0.6
  ctx.setFontSize(fs)
  ctx.setFillStyle('rgba(0,0,0,0.28)')
  ctx.setTextAlign('center')

  ctx.fillText(pd.format('MM.DD'), toX(1), xLabelY)

  if (held > 5) {
    const m1 = Math.floor(held * 0.33)
    const m2 = Math.floor(held * 0.66)
    ctx.fillText(pd.add(m1 - 1, 'day').format('MM.DD'), toX(m1), xLabelY)
    if (m2 !== held - 1 && m2 !== held) {
      ctx.fillText(pd.add(m2 - 1, 'day').format('MM.DD'), toX(m2), xLabelY)
    }
  } else if (held > 3) {
    const mid = Math.floor(held / 2)
    ctx.fillText(pd.add(mid - 1, 'day').format('MM.DD'), toX(mid), xLabelY)
  }

  if (held > 2) ctx.fillText('昨天', toX(held - 1), xLabelY)
  ctx.fillText('今天', toX(held), xLabelY)

  ctx.draw()
}

function xToDay(touchX: number): number {
  const { ml, cw, xMax } = chartLayout
  const ratio = (touchX - ml) / cw
  const day = Math.round(1 + ratio * (xMax - 1))
  return Math.max(1, Math.min(day, chartLayout.held))
}

function onChartTouch(e: any) {
  const touch = e.touches?.[0] || e.changedTouches?.[0]
  if (!touch) return
  const day = xToDay(touch.x)
  lastHighlightDay = day
  drawCostChart(day)
}

function onChartTouchEnd(_e: any) {
  // 保持在用户选中的那一天，不自动回弹
}

async function changeStatus(status: AssetStatus) {
  if (!asset.value || asset.value.status === status) return

  if (status === 'sold') {
    uni.navigateTo({ url: `/pages/asset-lifecycle/index?id=${encodeURIComponent(assetId.value)}` })
    return
  }

  try {
    const payload: UpdateAssetInput = { status }
    await assetStore.updateAsset(assetId.value, payload)
    asset.value = { ...asset.value, status }
    info.value = assetStore.getCPDInfo(asset.value)
    uni.showToast({ title: '状态已更新', icon: 'success' })
  } catch {
    // error handled by store
  }
}

function goEdit() {
  uni.navigateTo({ url: `/pages/asset-edit/index?id=${encodeURIComponent(assetId.value)}` })
}

function goMaintain() {
  uni.navigateTo({ url: `/pages/maintenance-add/index?assetId=${encodeURIComponent(assetId.value)}` })
}

async function loadMaintenanceRecords(id: string) {
  maintenanceLoading.value = true
  try {
    maintenanceRecords.value = await maintenanceApi.listByAsset(id)
  } catch {
    // 静默失败
  } finally {
    maintenanceLoading.value = false
  }
}

async function deleteMaintenanceRecord(recordId: string) {
  const confirmed = await new Promise<boolean>((res) => {
    uni.showModal({
      title: '删除记录',
      content: '确认删除这条维护记录？',
      confirmText: '删除',
      confirmColor: '#C97C6D',
      success: (r) => res(r.confirm),
    })
  })
  if (!confirmed) return
  try {
    await maintenanceApi.delete(recordId)
    maintenanceRecords.value = maintenanceRecords.value.filter(r => r.id !== recordId)
    uni.showToast({ title: '已删除', icon: 'success' })
  } catch {
    uni.showToast({ title: '删除失败', icon: 'none' })
  }
}

async function handleDelete() {
  const confirmed = await new Promise<boolean>((res) => {
    uni.showModal({
      title: '删除资产',
      content: `确认删除「${asset.value?.name}」？此操作不可恢复。`,
      confirmText: '删除',
      confirmColor: '#C97C6D',
      success: (r) => res(r.confirm),
    })
  })
  if (!confirmed) return
  try {
    await assetStore.deleteAsset(assetId.value)
    uni.showToast({ title: '已删除', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 600)
  } catch {
    uni.showToast({ title: '删除失败，请重试', icon: 'none' })
  }
}

onShareAppMessage(() => {
  const name = asset.value?.name || '物品详情'
  return {
    title: `${name} — 数数家当，AI物品管理与日均成本追踪`,
    path: `/pages/asset-detail/index?id=${encodeURIComponent(assetId.value)}`,
  }
})

onShareTimeline(() => {
  const name = asset.value?.name || '物品详情'
  return {
    title: `${name} — 数数家当，看看每天花了多少`,
  }
})
</script>


<style lang="scss" scoped>

/* ══ 基础页面 ══ */
.detail-page {
  min-height: 100vh;
  background-color: $color-bg-base;
}

.skeleton-full {
  min-height: 100vh;
  background: linear-gradient(180deg, #E8E5DF 35%, $color-bg-base 35%);
  animation: shimmer 1.5s infinite;
}
@keyframes shimmer {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.not-found {
  padding: $spacing-xl $spacing-page;
  color: $color-text-secondary;
  text-align: center;
}

/* ══ Hero 区 ══ */
.hero-section {
  width: 100%;
  padding: 36rpx $spacing-page 28rpx;
  display: flex;
  flex-direction: column;
  gap: 0;
  box-sizing: border-box;
}

.hero-top-row {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 20rpx;
  width: 100%;
}

.hero-image-wrap {
  width: 120rpx;
  height: 120rpx;
  border-radius: 20rpx;
  background: rgba(255,255,255,0.7);
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.hero-img {
  width: 120rpx;
  height: 120rpx;
}

.hero-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.3;
}

.hero-placeholder-icon {
  width: 36rpx;
  height: 36rpx;
  border: 3rpx solid $color-text-secondary;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hpi-lens {
  width: 14rpx;
  height: 14rpx;
  border: 2rpx solid $color-text-secondary;
  border-radius: 50%;
}

/* 右侧信息区：明确宽度 = 屏幕 - 两侧padding - 图片 - gap */
.hero-info {
  width: calc(750rpx - #{$spacing-page} * 2 - 120rpx - 20rpx);
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding-top: 2rpx;
}

.hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  align-items: center;
}

.hero-status-badge {
  display: inline-flex;
  align-items: center;
  height: 36rpx;
  padding: 0 14rpx;
  border-radius: 20rpx;
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1;

  &.status-active   { background: rgba(88,129,87,0.12); color: #3A5A40; }
  &.status-idle     { background: rgba(176,141,106,0.12); color: #7B6B52; }
  &.status-scrapped { background: rgba(140,140,140,0.12); color: #666; }
  &.status-sold     { background: rgba(100,100,100,0.10); color: #888; }
}

.hero-status-text { font-size: 20rpx; line-height: 1; }

.hero-expiry-badge {
  display: inline-flex;
  align-items: center;
  height: 36rpx;
  padding: 0 14rpx;
  border-radius: 20rpx;
  border: 1.5rpx solid;
}

.hero-expiry-text { font-size: 20rpx; font-weight: 700; line-height: 1; }

.hero-expiry-text {
  font-size: 20rpx;
  font-weight: 700;
}

/* 名称：view 块级，自动换行，不截断 */
.hero-name-block { width: 100%; }

.hero-name {
  font-size: 30rpx;
  font-weight: 800;
  color: $color-text-primary;
  line-height: 1.45;
  letter-spacing: -0.5rpx;
}

.hero-meta-row {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.hero-meta-text {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.hero-meta-dot {
  font-size: 22rpx;
  color: $color-text-secondary;
  opacity: 0.4;
}

/* ══ 内容区 ══ */
.content-body {
  padding: 0 $spacing-page 32rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-top: -4rpx;
}

/* ── 核心指标三栏 ── */
.metrics-card {
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: $card-shadow;
  display: flex;
  align-items: center;
  padding: 28rpx 0;
}

.metric-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0 28rpx;
  gap: 6rpx;

  &.metric-item-center { align-items: center; }
  &.metric-item-right  { align-items: flex-end; }
}

.metric-val {
  font-size: 36rpx;
  font-weight: 800;
  color: $color-text-primary;
  letter-spacing: -0.5rpx;

  &.metric-val-green { color: $color-forest; }
}

.metric-label {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.metric-divider {
  width: 1rpx;
  height: 44rpx;
  background: $color-mist;
  flex-shrink: 0;
}

/* ── 通用 section 卡片 ── */
.section-card {
  background: $color-bg-card;
  border-radius: $radius-card;
  box-shadow: $card-shadow;
  padding: 32rpx;
}

.section-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: $color-text-primary;
}

.section-badge {
  font-size: 28rpx;
  font-weight: 700;
}

.section-hint {
  font-size: $font-small;
  color: $color-text-secondary;
}

/* ── 资产档案 ── */
.archive-list {
  display: flex;
  flex-direction: column;
}

.archive-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 0;
  border-bottom: 1rpx solid $color-mist;

  &:last-child { border-bottom: none; }
}

.archive-key {
  font-size: 26rpx;
  color: $color-text-secondary;
}

.archive-val {
  font-size: 26rpx;
  font-weight: 500;
  color: $color-text-primary;
  text-align: right;
  max-width: 60%;
}

/* ── 进度条 ── */
.progress-track {
  height: 16rpx;
  background: rgba(0,0,0,0.07);
  border-radius: $radius-full;
  overflow: hidden;
  margin-bottom: 12rpx;
}

.progress-fill-gradient {
  height: 100%;
  border-radius: $radius-full;
  transition: width 0.6s ease;
  min-width: 4rpx;
}

.progress-endpoints {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.progress-ep-text {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.progress-chips {
  display: flex;
  align-items: center;
  gap: 0;
  padding-top: 8rpx;
}

.p-chip {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 4rpx;
}

.p-chip-num {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
  letter-spacing: -0.5rpx;

  &.residual-val { color: $color-forest; }
}

.p-chip-unit {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.p-chip-sep {
  width: 1rpx;
  height: 36rpx;
  background: $color-mist;
  margin: 0 20rpx;
  flex-shrink: 0;
}

/* ── 图表区 ── */
.chart-section {
  padding: 32rpx 32rpx 0;
}

.chart-canvas {
  width: 100%;
  height: 360rpx;
}

/* ── 状态切换 ── */
.seg-ctrl {
  display: flex;
  background-color: $color-mist;
  border-radius: $radius-btn;
  padding: 4rpx;
  gap: 4rpx;
}

.seg-item {
  flex: 1;
  height: 64rpx;
  border-radius: calc(#{$radius-btn} - 4rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s;

  &.active {
    background-color: $color-bg-card;
    box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.10);
  }
}

.seg-text {
  font-size: 26rpx;
  color: $color-text-secondary;
  font-weight: 500;

  .active & {
    color: $color-forest;
    font-weight: 700;
  }
}

/* ── 出售记录 ── */
.sale-row {
  display: flex;
  justify-content: space-between;
  padding: $spacing-xs 0;
}

.sale-label {
  font-size: $font-body;
  color: $color-text-secondary;
}

.sale-value {
  font-size: $font-body;
  font-weight: 600;
  color: $color-text-primary;
  &.cost { color: $color-alert; }
}

/* ── 底部操作按钮 ── */
.action-row {
  display: flex;
  gap: 16rpx;
  padding-bottom: calc(#{$spacing-lg} + env(safe-area-inset-bottom));
  margin-top: 8rpx;
}

.action-btn {
  flex: 1;
  height: 88rpx;
  border-radius: $radius-btn;
  font-size: $font-body;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}

.btn-edit {
  background-color: $color-forest;
  color: #fff;
  border: none;
  box-shadow: 0 4rpx 20rpx rgba(58,90,64,0.25);
}

.btn-delete {
  background: none;
  border: 1.5rpx solid $color-alert;
  color: $color-alert;
  flex: 0.6;
}

/* ── 维护记录（保留样式，暂时隐藏） ── */
.maintain-section { display: none; }

</style>
