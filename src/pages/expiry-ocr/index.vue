<template>
  <view class="expiry-ocr-page">
    <view :style="{ height: statusBarH + 'px' }" />

    <!-- ── 阶段一：连拍选图 ── -->
    <template v-if="stage === 'pick'">
      <view class="page-header">
        <text class="page-title">拍照识别保质期</text>
        <text class="page-sub">拍摄或选择商品包装背面，一次可识别多张</text>
      </view>

      <!-- 图片预览区 -->
      <scroll-view class="thumb-scroll" scroll-x>
        <view class="thumb-row">
          <view
            v-for="(img, idx) in photos"
            :key="idx"
            class="thumb-wrap"
          >
            <image :src="img" class="thumb-img" mode="aspectFill" />
            <view class="thumb-del" @tap.stop="removePhoto(idx)">
              <text class="thumb-del-icon">×</text>
            </view>
          </view>

          <!-- 添加按钮（最多 10 张） -->
          <view v-if="photos.length < 10" class="thumb-add" @tap="addPhotos">
            <text class="thumb-add-icon">+</text>
            <text class="thumb-add-text">{{ photos.length === 0 ? '拍照 / 相册' : '继续添加' }}</text>
          </view>
        </view>
      </scroll-view>

      <text class="photo-count-hint" v-if="photos.length > 0">已选 {{ photos.length }} 张，最多 10 张</text>

      <!-- 空态提示 -->
      <view v-if="photos.length === 0" class="empty-hint">
        <view class="empty-icon-wrap">
          <view class="ei-body">
            <view class="ei-bump"></view>
            <view class="ei-lens-outer"><view class="ei-lens-inner"></view></view>
          </view>
        </view>
        <text class="empty-title">拍摄商品包装背面</text>
        <text class="empty-desc">可识别生产日期、保质期</text>
        <text class="empty-desc">自动计算到期日期</text>
      </view>

      <view class="bottom-bar">
        <button
          class="btn-primary"
          :disabled="photos.length === 0"
          @tap="startAnalyze"
        >
          开始识别（{{ photos.length }} 张）
        </button>
      </view>
    </template>

    <!-- ── 阶段二：AI 批量分析 ── -->
    <template v-if="stage === 'analyze'">
      <view class="analyze-header">
        <text class="analyze-title">AI 识别中</text>
        <text class="analyze-sub">{{ doneCount }}/{{ photos.length }} 张完成</text>
      </view>

      <!-- 总进度条 -->
      <view class="total-progress-bar">
        <view class="total-progress-fill" :style="{ width: totalProgress + '%' }">
          <view class="progress-shimmer"></view>
        </view>
      </view>

      <scroll-view class="result-scroll" scroll-y>
        <view class="result-list">
          <view
            v-for="(item, idx) in analyzeItems"
            :key="idx"
            class="result-card"
            :class="{ 'card-done': item.status === 'done', 'card-fail': item.status === 'fail' }"
          >
            <image :src="item.photo" class="card-thumb" mode="aspectFill" />
            <view class="card-body">
              <template v-if="item.status === 'pending'">
                <text class="card-wait">等待中...</text>
              </template>
              <template v-else-if="item.status === 'processing'">
                <view class="card-processing">
                  <view class="dot-anim"><view class="dot"></view><view class="dot"></view><view class="dot"></view></view>
                  <text class="card-processing-text">分析中</text>
                </view>
              </template>
              <template v-else-if="item.status === 'fail'">
                <view class="card-fail-row">
                  <text class="card-fail-icon">!</text>
                  <text class="card-fail-text">识别失败</text>
                </view>
                <view class="card-retry-btn" @tap="retryItem(idx)">
                  <text class="card-retry-text">重试</text>
                </view>
              </template>
              <template v-else>
                <view class="card-items-wrap">
                  <view
                    v-for="(r, ri) in item.results"
                    :key="ri"
                    class="card-result-row"
                  >
                    <text class="cr-name">{{ r.name || '未识别' }}</text>
                    <text class="cr-expiry" :class="{ 'cr-uncertain': r.expiryLevel === 'low' }">
                      到期：{{ r.expiryDate || '未知' }}{{ r.expiryLevel === 'low' ? ' ⚠️' : '' }}
                    </text>
                  </view>
                </view>
              </template>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 全部完成后才出现确认按钮 -->
      <view v-if="allAnalyzed" class="bottom-bar">
        <button class="btn-primary" @tap="goConfirm">确认并编辑（{{ validResults.length }} 条）</button>
      </view>
    </template>

    <!-- ── 阶段三：编辑确认 ── -->
    <template v-if="stage === 'confirm'">
      <view class="page-header">
        <text class="page-title">确认识别结果</text>
        <text class="page-sub">低置信度字段用橙色标注，请核对后保存</text>
      </view>

      <scroll-view class="confirm-scroll" scroll-y>
        <view class="confirm-list">
          <view
            v-for="(item, idx) in confirmItems"
            :key="idx"
            class="confirm-card"
          >
            <!-- 卡片头部：序号 + 勾选 -->
            <view class="confirm-card-header">
              <view class="confirm-idx-badge">
                <text class="confirm-idx-text">{{ idx + 1 }}</text>
              </view>
              <view class="confirm-toggle" @tap="item.selected = !item.selected">
                <view class="confirm-check" :class="{ checked: item.selected }">
                  <text v-if="item.selected" class="confirm-check-mark">✓</text>
                </view>
                <text class="confirm-check-label">{{ item.selected ? '录入' : '跳过' }}</text>
              </view>
            </view>

            <view v-if="item.selected" class="confirm-fields">
              <!-- 物品名称 -->
              <view class="cf-row">
                <text class="cf-label">物品名称 <text class="required">*</text></text>
                <view class="cf-badge-row">
                  <view v-if="item.nameLevel === 'low'" class="cf-badge">⚠️ 请确认</view>
                </view>
                <input
                  v-model="item.name"
                  class="cf-input"
                  :class="{ 'cf-low': item.nameLevel === 'low' }"
                  placeholder="商品名称"
                  maxlength="40"
                />
              </view>

              <!-- 类型标签 -->
              <view class="cf-row cf-type-row">
                <view class="cf-type-label-wrap">
                  <text class="cf-label">类型</text>
                  <text v-if="!item.expiryType" class="cf-inferring">识别中...</text>
                </view>
                <input
                  v-model="item.expiryType"
                  class="cf-input cf-type-input"
                  :class="{ 'cf-type-filled': !!item.expiryType }"
                  placeholder="自动识别中"
                  maxlength="10"
                />
              </view>

              <!-- 生产日期 -->
              <view class="cf-row">
                <text class="cf-label">生产日期</text>
                <view v-if="item.autoFilledDate" class="cf-autofill-hint">
                  <text class="cf-autofill-text">未在包装上识别到生产日期，已默认为今天，可点击修改</text>
                </view>
                <picker mode="date" :value="item.manufactureDate" @change="(e:any) => onManufactureDateChange(item, e.detail.value)">
                  <view class="cf-picker" :class="{ 'cf-low': !item.manufactureDate, 'cf-autofill': item.autoFilledDate }">
                    {{ item.manufactureDate || '未识别，点击选择' }}
                  </view>
                </picker>
              </view>

              <!-- 保质期 -->
              <view class="cf-row">
                <text class="cf-label">保质期</text>
                <text class="cf-shelf-text">{{ item.shelfLifeText || '未识别' }}</text>
              </view>

              <!-- 到期日 -->
              <view class="cf-row">
                <text class="cf-label">到期日期 <text class="required">*</text></text>
                <view class="cf-badge-row">
                  <view v-if="item.expiryLevel === 'low' && !item.autoCalced" class="cf-badge">⚠️ 请确认</view>
                  <view v-if="item.autoCalced" class="cf-badge-ok">
                    <text class="cf-badge-ok-dot">●</text> 已自动计算
                  </view>
                </view>
                <picker mode="date" :value="item.expiryDate" @change="(e:any) => { item.expiryDate = e.detail.value; item.autoCalced = false }">
                  <view class="cf-picker" :class="{ 'cf-low': (item.expiryLevel === 'low' || !item.expiryDate) && !item.autoCalced, 'cf-ok': item.autoCalced }">
                    {{ item.expiryDate || '未识别，点击选择' }}
                  </view>
                </picker>
              </view>

              <!-- 提前提醒 -->
              <view class="cf-row cf-remind-row">
                <text class="cf-label">提前提醒</text>
                <view class="cf-remind-inline">
                  <text class="cf-remind-pre">到期前</text>
                  <input class="cf-remind-input" type="number" v-model="item.remindDays" placeholder="30" maxlength="3" />
                  <text class="cf-remind-suf">天提醒我</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>

      <view class="bottom-bar">
        <button
          class="btn-primary"
          :disabled="selectedCount === 0 || saving"
          :loading="saving"
          @tap="handleSave"
        >
          {{ saving ? '保存中...' : '全部保存（' + selectedCount + ' 条）' }}
        </button>
      </view>
    </template>

    <PaywallModal v-if="showPaywall" scene="expiry_limit" @close="showPaywall = false" @buy="handlePaywallBuy" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { cloudApi } from '../../api/cloud'
import { useAssetStore } from '../../stores/useAssetStore'
import { useMembershipStore } from '../../stores/useMembershipStore'
import PaywallModal from '../../components/ui/PaywallModal.vue'
import dayjs from 'dayjs'

const assetStore = useAssetStore()
const membershipStore = useMembershipStore()

const statusBarH = ref(uni.getWindowInfo().statusBarHeight ?? 0)
const stage = ref<'pick' | 'analyze' | 'confirm'>('pick')
const photos = ref<string[]>([])
const showPaywall = ref(false)
const saving = ref(false)

// ── 分析阶段 ──
interface AnalyzeItem {
  photo: string
  status: 'pending' | 'processing' | 'done' | 'fail'
  results: Array<{
    name: string
    nameLevel: 'high' | 'low'
    manufactureDate: string
    shelfLifeText: string
    shelfLifeDays: number
    expiryDate: string
    expiryLevel: 'high' | 'low'
  }>
}
const analyzeItems = ref<AnalyzeItem[]>([])
const doneCount = computed(() => analyzeItems.value.filter(i => i.status === 'done' || i.status === 'fail').length)
const totalProgress = computed(() => analyzeItems.value.length === 0 ? 0 : Math.round(doneCount.value / analyzeItems.value.length * 100))
const allAnalyzed = computed(() => analyzeItems.value.length > 0 && analyzeItems.value.every(i => i.status === 'done' || i.status === 'fail'))
const validResults = computed(() => {
  const list: AnalyzeItem['results'][0][] = []
  for (const item of analyzeItems.value) {
    if (item.status === 'done') list.push(...item.results)
  }
  return list
})

// ── 确认阶段 ──
interface ConfirmItem {
  name: string
  nameLevel: 'high' | 'low'
  manufactureDate: string
  shelfLifeText: string
  shelfLifeDays: number
  expiryDate: string
  expiryLevel: 'high' | 'low'
  remindDays: string
  selected: boolean
  autoCalced: boolean
  autoFilledDate: boolean
  expiryType: string
}
const confirmItems = reactive<ConfirmItem[]>([])
const selectedCount = computed(() => confirmItems.filter(i => i.selected).length)

function addPhotos() {
  const remain = 10 - photos.value.length
  uni.chooseMedia({
    count: remain,
    mediaType: ['image'],
    sourceType: ['album', 'camera'],
    success(res) {
      const paths = res.tempFiles.map((f: any) => f.tempFilePath)
      photos.value.push(...paths)
    },
  })
}

function removePhoto(idx: number) {
  photos.value.splice(idx, 1)
}

async function startAnalyze() {
  stage.value = 'analyze'
  analyzeItems.value = photos.value.map(p => ({
    photo: p,
    status: 'pending',
    results: [],
  }))

  // 逐张串行识别（避免并发过多导致 Token 超限或超时）
  for (let i = 0; i < analyzeItems.value.length; i++) {
    await analyzeOne(i)
  }
}

async function analyzeOne(idx: number) {
  const item = analyzeItems.value[idx]
  item.status = 'processing'
  try {
    const results = await cloudApi.aiOcrExpiry(item.photo)
    item.results = results
    item.status = 'done'
  } catch (e: any) {
    console.error('[expiry-ocr] 识别失败', e?.message)
    item.status = 'fail'
  }
}

async function retryItem(idx: number) {
  await analyzeOne(idx)
}

function addShelfLife(base: string, text: string, fallbackDays: number): string {
  const parsed = dayjs(base)
  if (!parsed.isValid()) return ''
  let d = parsed
  const yearMatch = text.match(/(\d+)\s*年/)
  const monthMatch = text.match(/(\d+)\s*个?月/)
  const dayMatch = text.match(/(\d+)\s*天/)

  if (yearMatch || monthMatch) {
    if (yearMatch) d = d.add(parseInt(yearMatch[1]), 'year')
    if (monthMatch) d = d.add(parseInt(monthMatch[1]), 'month')
    return d.format('YYYY-MM-DD')
  }
  if (dayMatch) return d.add(parseInt(dayMatch[1]), 'day').format('YYYY-MM-DD')
  if (fallbackDays > 0) return d.add(fallbackDays, 'day').format('YYYY-MM-DD')
  return ''
}

function goConfirm() {
  confirmItems.splice(0, confirmItems.length)
  const today = dayjs().format('YYYY-MM-DD')
  for (const r of validResults.value) {
    let mDate = r.manufactureDate
    let eDate = r.expiryDate
    let autoFilled = false
    let autoCalced = false

    if (!mDate && (r.shelfLifeText || r.shelfLifeDays > 0)) {
      mDate = today
      autoFilled = true
      eDate = addShelfLife(today, r.shelfLifeText, r.shelfLifeDays)
      autoCalced = !!eDate
    }

    confirmItems.push({
      ...r,
      manufactureDate: mDate,
      expiryDate: eDate,
      remindDays: '30',
      selected: true,
      autoCalced,
      autoFilledDate: autoFilled,
      expiryType: '',
    })
  }
  stage.value = 'confirm'
  // 批量异步推断类型标签（不阻塞页面切换）
  confirmItems.forEach(async (item) => {
    if (!item.name) return
    try {
      const t = await cloudApi.inferExpiryType(item.name)
      if (t) item.expiryType = t
    } catch { /* ignore */ }
  })
}

function onManufactureDateChange(item: ConfirmItem, newDate: string) {
  item.manufactureDate = newDate
  item.autoFilledDate = false
  if (newDate && (item.shelfLifeText || item.shelfLifeDays > 0)) {
    const calc = addShelfLife(newDate, item.shelfLifeText, item.shelfLifeDays)
    if (calc) {
      item.expiryDate = calc
      item.autoCalced = true
    }
  }
}

function handlePaywallBuy(plan?: string) {
  showPaywall.value = false
  const query = plan ? `?plan=${plan}` : ''
  uni.navigateTo({ url: `/pages/membership/index${query}` })
}

async function handleSave() {
  if (saving.value) return
  const toSave = confirmItems.filter(i => i.selected && i.name.trim() && i.expiryDate)
  if (toSave.length === 0) {
    uni.showToast({ title: '至少选择一条有效记录', icon: 'none' })
    return
  }

  // 会员限制检查（整批）
  const currentCount = assetStore.expiryAssets.length
  if (!membershipStore.canAddExpiry(currentCount + toSave.length - 1)) {
    showPaywall.value = true
    return
  }

  saving.value = true
  try {
    for (const item of toSave) {
      await assetStore.createAsset({
        name: item.name.trim(),
        expiry_date: item.expiryDate,
        expiry_type: item.expiryType || '保质期',
        expiry_remind_days: parseInt(item.remindDays) || 30,
        purchase_price: null,
        purchase_date: item.manufactureDate || null,
        preset_lifespan_days: item.shelfLifeDays || null,
        source: 'ai_ocr',
      })
    }
    uni.showToast({ title: `成功添加 ${toSave.length} 条`, icon: 'success' })
    setTimeout(() => uni.navigateBack(), 900)
  } catch (e: any) {
    uni.showToast({ title: e?.message || '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.expiry-ocr-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
}

.page-header {
  padding: 32rpx $spacing-page 20rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
}
.page-sub {
  font-size: 24rpx;
  color: $color-text-secondary;
}

/* ── 连拍区 ── */
.thumb-scroll {
  padding: 0 $spacing-page;
  white-space: nowrap;
}
.thumb-row {
  display: flex;
  gap: 20rpx;
  padding: 16rpx 0;
  align-items: flex-start;
}
.thumb-wrap {
  position: relative;
  flex-shrink: 0;
}
.thumb-img {
  width: 180rpx;
  height: 240rpx;
  border-radius: $radius-card;
}
.thumb-del {
  position: absolute;
  top: -12rpx;
  right: -12rpx;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background-color: rgba(0,0,0,0.55);
  display: flex;
  align-items: center;
  justify-content: center;
}
.thumb-del-icon {
  font-size: 28rpx;
  color: #fff;
  line-height: 1;
}
.thumb-add {
  flex-shrink: 0;
  width: 180rpx;
  height: 240rpx;
  border-radius: $radius-card;
  border: 2rpx dashed $color-forest;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  background-color: rgba(58,90,64,0.04);
}
.thumb-add-icon {
  font-size: 56rpx;
  color: $color-forest;
  line-height: 1;
}
.thumb-add-text {
  font-size: 22rpx;
  color: $color-forest;
}
.photo-count-hint {
  padding: 0 $spacing-page 8rpx;
  font-size: 22rpx;
  color: $color-text-secondary;
}

/* ── 空态 ── */
.empty-hint {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 80rpx $spacing-page;
}
.empty-icon-wrap { margin-bottom: 8rpx; }
.ei-body {
  position: relative;
  width: 100rpx;
  height: 76rpx;
  border: 4rpx solid $color-text-secondary;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.35;
}
.ei-bump {
  position: absolute;
  top: -15rpx;
  left: 50%;
  margin-left: -20rpx;
  width: 40rpx;
  height: 15rpx;
  border: 4rpx solid $color-text-secondary;
  border-bottom: none;
  border-radius: 8rpx 8rpx 0 0;
  background-color: $color-bg-base;
}
.ei-lens-outer {
  width: 50rpx;
  height: 50rpx;
  border-radius: 50%;
  border: 4rpx solid $color-text-secondary;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ei-lens-inner {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background-color: $color-text-secondary;
  opacity: 0.5;
}
.empty-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-text-primary;
}
.empty-desc {
  font-size: 24rpx;
  color: $color-text-secondary;
  text-align: center;
}

/* ── 分析阶段 ── */
.analyze-header {
  padding: 32rpx $spacing-page 16rpx;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}
.analyze-title {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-text-primary;
}
.analyze-sub {
  font-size: 26rpx;
  color: $color-forest;
  font-weight: 600;
}

.total-progress-bar {
  margin: 0 $spacing-page 24rpx;
  height: 8rpx;
  background-color: rgba(58,90,64,0.12);
  border-radius: 4rpx;
  overflow: hidden;
  position: relative;
}
.total-progress-fill {
  height: 100%;
  background-color: $color-forest;
  border-radius: 4rpx;
  transition: width 0.4s ease;
  position: relative;
  overflow: hidden;
}
.progress-shimmer {
  position: absolute;
  top: 0; bottom: 0;
  width: 60%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
  animation: shimmer-move 1.5s infinite;
}
@keyframes shimmer-move {
  0% { left: -60%; }
  100% { left: 120%; }
}

.result-scroll { flex: 1; }
.result-list {
  padding: 0 $spacing-page;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.result-card {
  background-color: $color-bg-card;
  border-radius: $radius-card;
  padding: 24rpx;
  display: flex;
  gap: 20rpx;
  align-items: flex-start;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
  border: 2rpx solid transparent;
  transition: border-color 0.2s;
  &.card-done { border-color: rgba(58,90,64,0.2); }
  &.card-fail { border-color: rgba(200,80,60,0.2); }
}
.card-thumb {
  width: 100rpx;
  height: 130rpx;
  border-radius: $radius-sm;
  flex-shrink: 0;
}
.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.card-wait {
  font-size: 26rpx;
  color: $color-text-secondary;
}
.card-processing {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.dot-anim {
  display: flex;
  gap: 6rpx;
  align-items: center;
}
.dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background-color: $color-forest;
  animation: dot-bounce 1.2s infinite;
  &:nth-child(2) { animation-delay: 0.2s; }
  &:nth-child(3) { animation-delay: 0.4s; }
}
@keyframes dot-bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
}
.card-processing-text {
  font-size: 26rpx;
  color: $color-text-secondary;
}
.card-fail-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.card-fail-icon {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background-color: #E8534A;
  color: #fff;
  text-align: center;
  line-height: 36rpx;
  font-size: 22rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.card-fail-text {
  font-size: 26rpx;
  color: #E8534A;
}
.card-retry-btn {
  margin-top: 8rpx;
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  border: 2rpx solid $color-forest;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
}
.card-retry-text { font-size: 24rpx; color: $color-forest; }

.card-items-wrap { display: flex; flex-direction: column; gap: 10rpx; }
.card-result-row { display: flex; flex-direction: column; gap: 4rpx; }
.cr-name { font-size: 28rpx; font-weight: 600; color: $color-text-primary; }
.cr-expiry { font-size: 24rpx; color: $color-text-secondary; }
.cr-uncertain { color: #C06A20; }

/* ── 确认阶段 ── */
.confirm-scroll { flex: 1; }
.confirm-list {
  padding: 0 $spacing-page 24rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.confirm-card {
  background-color: $color-bg-card;
  border-radius: $radius-card;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}
.confirm-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.confirm-idx-badge {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background-color: rgba(58,90,64,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}
.confirm-idx-text { font-size: 22rpx; font-weight: 700; color: $color-forest; }
.confirm-toggle {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.confirm-check {
  width: 40rpx;
  height: 40rpx;
  border-radius: 8rpx;
  border: 2rpx solid $color-mist;
  display: flex;
  align-items: center;
  justify-content: center;
  &.checked { background-color: $color-forest; border-color: $color-forest; }
}
.confirm-check-mark { font-size: 24rpx; color: #fff; }
.confirm-check-label { font-size: 24rpx; color: $color-text-secondary; }

.confirm-fields { display: flex; flex-direction: column; gap: 20rpx; }
.cf-row { display: flex; flex-direction: column; gap: 8rpx; }
.cf-label {
  font-size: 24rpx;
  font-weight: 600;
  color: $color-text-secondary;
}
.required { color: #D4956A; }
.cf-badge-row { display: flex; }
.cf-badge {
  font-size: 20rpx;
  color: #8a6500;
  background-color: rgba(200,160,80,0.12);
  padding: 4rpx 12rpx;
  border-radius: $radius-full;
}
.cf-badge-ok {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: #2D5A35;
  background-color: rgba(88,129,87,0.15);
  padding: 5rpx 14rpx;
  border-radius: $radius-full;
  border: 1rpx solid rgba(88,129,87,0.3);
}

.cf-badge-ok-dot {
  font-size: 12rpx;
  color: #588157;
  line-height: 1;
}
.cf-input {
  background-color: $color-bg-base;
  border-radius: $radius-sm;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: $color-text-primary;
  border: 2rpx solid transparent;
  &.cf-low { border-color: rgba(200,160,80,0.4); background-color: rgba(200,160,80,0.06); }
}
.cf-picker {
  background-color: $color-bg-base;
  border-radius: $radius-sm;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: $color-text-primary;
  border: 2rpx solid transparent;
  &.cf-low { border-color: rgba(200,160,80,0.4); background-color: rgba(200,160,80,0.06); color: #C06A20; }
  &.cf-ok  {
    border-color: rgba(88,129,87,0.45);
    background-color: rgba(88,129,87,0.10);
    color: #2D5A35;
    font-weight: 600;
  }
}
/* 类型行 */
.cf-type-row { gap: 6rpx; }
.cf-type-label-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.cf-inferring {
  font-size: 20rpx;
  color: $color-text-secondary;
  opacity: 0.6;
}
.cf-type-input {
  font-size: 26rpx;
  color: $color-text-secondary;
}
.cf-type-filled {
  color: $color-forest !important;
  font-weight: 600;
  background-color: rgba(88,129,87,0.06) !important;
}

.cf-autofill {
  border-color: rgba(88,129,87,0.35) !important;
  background-color: rgba(88,129,87,0.06) !important;
  color: $color-text-primary !important;
}
.cf-autofill-hint {
  display: flex;
  align-items: flex-start;
  gap: 8rpx;
  padding: 12rpx 16rpx;
  background-color: rgba(88,129,87,0.08);
  border-radius: $radius-sm;
  border-left: 4rpx solid $color-forest;
}
.cf-autofill-text {
  font-size: 22rpx;
  color: #3A5A40;
  line-height: 1.5;
}

.cf-shelf-text {  font-size: 26rpx;
  color: $color-text-secondary;
  padding-left: 4rpx;
}
.cf-remind-row {}
.cf-remind-inline {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.cf-remind-pre, .cf-remind-suf {
  font-size: 26rpx;
  color: $color-text-secondary;
}
.cf-remind-input {
  width: 100rpx;
  text-align: center;
  background-color: $color-bg-base;
  border-radius: $radius-sm;
  padding: 16rpx 0;
  font-size: 28rpx;
  font-weight: 700;
  color: $color-text-primary;
  border: 2rpx solid $color-mist;
}

/* ── 公共底部按钮 ── */
.bottom-bar {
  position: fixed;
  bottom: env(safe-area-inset-bottom);
  left: 0;
  right: 0;
  padding: $spacing-md $spacing-page;
  background: linear-gradient(to top, $color-bg-base 80%, transparent);
}
.btn-primary {
  width: 100%;
  height: 96rpx;
  border-radius: $radius-btn;
  background-color: $color-forest;
  color: $color-mist;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &[disabled] { opacity: 0.45; }
  &::after { border: none; }
}
</style>
