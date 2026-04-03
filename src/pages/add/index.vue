<template>
  <view class="add-page">
    <!-- Tab 放在 scroll-view 外：批量列表滚动后仍可随时切换录入方式（小程序内 text 子节点有时不冒泡 tap，用 view + stop） -->
    <view class="entry-tabs-bar">
      <view class="entry-tabs">
        <view
          class="entry-tab"
          :class="{ active: entryMode === 'ocr' }"
          hover-class="entry-tab-hover"
          :hover-stay-time="70"
          @tap.stop="switchEntryMode('ocr')"
        >
          <view class="tab-main">截图识别</view>
          <view class="tab-sub">支持 1-5 张批量</view>
          <view class="tab-time">
            <view class="tab-time-dot tab-time-dot-slow"></view>
            <view class="tab-time-text">约 5-15s</view>
          </view>
        </view>
        <view
          class="entry-tab"
          :class="{ active: entryMode === 'text' }"
          hover-class="entry-tab-hover"
          :hover-stay-time="70"
          @tap.stop="switchEntryMode('text')"
        >
          <view class="tab-main">一句话录入</view>
          <view class="tab-sub">用文字描述物品</view>
          <view class="tab-time">
            <view class="tab-time-dot tab-time-dot-fast"></view>
            <view class="tab-time-text">约 1-2s</view>
          </view>
        </view>
      </view>
    </view>

    <scroll-view class="form-scroll" scroll-y :enable-back-to-top="true">
      <view class="form-body">

        <!-- ========== OCR 模式：单张上传 ========== -->
        <template v-if="entryMode === 'ocr' && !batchMode">
          <view class="upload-card" @tap="handleUploadTap">
            <template v-if="!ocrFilePath && !recognizing">
              <view class="upload-icon-wrap">
                <view class="ul-camera">
                  <view class="ul-bump"></view>
                  <view class="ul-lens-outer">
                    <view class="ul-lens-inner"></view>
                  </view>
                </view>
                <view class="ul-arrow">
                  <text class="arrow-text">↑</text>
                </view>
              </view>
              <text class="upload-title">点击上传商品相关图片</text>
              <text class="upload-sub">订单截图、购物小票等识别更准</text>
            </template>

            <template v-else-if="recognizing">
              <view class="upload-stack">
                <image :src="ocrFilePath" class="upload-preview" mode="aspectFill" />
                <view class="upload-mask">
                  <view class="ocr-progress-wrap">
                    <view class="ocr-progress-bar">
                      <view class="ocr-progress-fill" :style="{ width: ocrProgress + '%' }"></view>
                    </view>
                    <view class="ocr-stage-row">
                      <view class="ocr-stage-dot" :class="{ active: ocrStageIdx >= 0 }"></view>
                      <view class="ocr-stage-dot" :class="{ active: ocrStageIdx >= 1 }"></view>
                      <view class="ocr-stage-dot" :class="{ active: ocrStageIdx >= 2 }"></view>
                      <view class="ocr-stage-dot" :class="{ active: ocrStageIdx >= 3 }"></view>
                    </view>
                    <text class="ocr-stage-text">{{ ocrStageText }}</text>
                    <text class="ocr-tip-text">{{ ocrTip }}</text>
                  </view>
                </view>
              </view>
            </template>

            <template v-else>
              <view class="upload-stack">
                <image :src="ocrFilePath" class="upload-preview" mode="aspectFill" />
              </view>
              <view class="upload-result-bar" :class="{ 'result-fail': ocrFailed }">
                <view v-if="ocrFailed" class="result-content">
                  <text class="result-icon">✕</text>
                  <text class="result-text fail">识别失败，点击重新上传</text>
                </view>
                <view v-else class="result-content">
                  <text class="result-icon success-icon">✓</text>
                  <text class="result-text success">识别完成，点击可重新上传</text>
                </view>
              </view>
            </template>
          </view>

          <!-- 订单截图示例入口（打开示例弹层） -->
          <view
            v-if="!ocrFilePath && !recognizing"
            class="upload-foot-hint"
            hover-class="upload-foot-hint--hover"
            :hover-stay-time="60"
            @tap.stop="openOcrExampleModal"
          >
            <text class="upload-foot-hint__muted">不太确定截哪种图？</text>
            <text class="upload-foot-hint__link">看截图示例</text>
            <text class="upload-foot-hint__arrow"> →</text>
          </view>

          <view v-if="ocrFailed && ocrFilePath" class="retry-row" @tap="retryOcr">
            <text class="retry-link">重新识别当前图片</text>
          </view>

          <view v-if="ocrDone" class="conf-indicator">
            <view class="conf-dot" :class="overallConfidence === 'high' ? 'conf-dot-ok' : 'conf-dot-warn'"></view>
            <text class="conf-label">识别置信度：{{ overallConfidence === 'high' ? '高' : '低，建议核对' }}</text>
          </view>
        </template>

        <!-- ========== OCR 模式：批量识别结果（仅停留在截图识别 Tab 时展示，便于与一句话录入自由切换） ========== -->
        <template v-if="batchMode && entryMode === 'ocr'">
          <view class="batch-header">
            <text class="batch-title">批量识别结果</text>
            <view class="batch-header-right">
              <text class="batch-count">已选 {{ batchCheckedCount }}/{{ batchItems.length }} 件</text>
              <text class="batch-example-hint" @tap.stop="openOcrExampleModal">截图示例</text>
            </view>
          </view>

          <!-- 完成摘要 -->
          <view v-if="batchAllDone" class="batch-summary" :class="{ 'has-fail': batchFailCount > 0 }">
            <text class="batch-summary-text">
              识别完成：{{ batchSuccessCount }} 件成功
            </text>
            <text v-if="batchFailCount > 0" class="batch-summary-fail">
              {{ batchFailCount }} 件失败
            </text>
          </view>

          <view
            v-for="(item, idx) in batchItems"
            :key="idx"
            class="batch-card"
            :class="{
              unchecked: !item.checked && !item.error,
              'card-success': item.result && !item.error && !item.processing,
              'card-fail': item.error && !item.processing,
            }"
          >
            <!-- 缩略图 + 状态角标 -->
            <view class="batch-thumb-wrap">
              <image :src="item.filePath" class="batch-thumb" mode="aspectFill" />
              <view v-if="item.result && !item.error && !item.processing" class="thumb-badge success-badge">
                <text class="thumb-badge-icon">✓</text>
              </view>
              <view v-else-if="item.error && !item.processing" class="thumb-badge fail-badge">
                <text class="thumb-badge-icon">!</text>
              </view>
              <view v-else-if="item.processing" class="thumb-badge processing-badge">
                <view class="processing-spinner"></view>
              </view>
            </view>

            <!-- 内容区 -->
            <view class="batch-info">
              <template v-if="item.processing">
                <view class="batch-loading">
                  <view class="batch-dot-anim">
                    <view class="bdot"></view>
                    <view class="bdot"></view>
                    <view class="bdot"></view>
                  </view>
                  <text class="batch-loading-text">识别中...</text>
                </view>
              </template>
              <template v-else-if="item.error">
                <text class="batch-error-text">识别失败</text>
                <view class="batch-retry" @tap.stop="retryBatchItem(idx)">
                  <text class="batch-retry-text">点击重试</text>
                </view>
              </template>
              <template v-else-if="item.result">
                <text class="batch-name">{{ item.result.name.value || '未识别' }}</text>
                <view class="batch-meta">
                  <text class="batch-price">¥{{ item.result.price.value || '?' }}</text>
                  <text class="batch-date">{{ item.result.purchaseDate.value || '日期未知' }}</text>
                </view>
                <text v-if="item.result.category" class="batch-category-tag">{{ item.result.category }}</text>
              </template>
              <template v-else>
                <text class="batch-wait-text">等待识别</text>
              </template>
            </view>

            <!-- 选择框（仅识别成功后显示） -->
            <view
              v-if="item.result && !item.error && !item.processing"
              class="batch-checkbox"
              @tap.stop="toggleBatchItem(idx)"
            >
              <view class="checkbox-box" :class="{ checked: item.checked }">
                <text v-if="item.checked" class="checkbox-mark">✓</text>
              </view>
              <text class="checkbox-label">{{ item.checked ? '录入' : '跳过' }}</text>
            </view>
          </view>

          <view v-if="batchItems.length < 5 && !batchProcessing" class="batch-add-more" @tap="addMoreImages">
            <text class="batch-add-text">+ 继续添加图片</text>
          </view>
        </template>

        <!-- ========== 一句话录入模式 ========== -->
        <template v-if="entryMode === 'text' && !nlParseDone">
          <view class="nl-card">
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
              <text class="voice-hint">键盘左下角可切换语音输入</text>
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
        </template>

        <!-- ========== 确认卡片（OCR 单张识别 / NL 解析均用此卡片） ========== -->
        <template v-if="showConfirmCard">
          <view class="ncc-card">
            <!-- 顶部状态条 -->
            <view class="ncc-status-bar">
              <view class="ncc-status-left">
                <text class="ncc-status-spark">✨</text>
                <text class="ncc-status-text">{{ entryMode === 'text' ? '解析完成' : '识别完成' }}</text>
              </view>
              <view v-if="entryMode === 'text'" class="ncc-reset" @tap="resetNlParse">
                <text class="ncc-reset-text">重新输入</text>
              </view>
            </view>

            <!-- 主体：商品名 hero -->
            <view class="ncc-hero">
              <view class="ncc-name-wrap">
                <text v-if="ocrDone && form.nameConf === 'low'" class="ncc-warn-dot"></text>
                <input
                  v-model="form.name"
                  class="ncc-name-input"
                  placeholder="商品名称"
                  maxlength="50"
                />
              </view>
              <!-- 标签芯片 -->
              <view class="ncc-tag-row">
                <view v-if="catInferring" class="ncc-chip ncc-chip-loading">
                  <text class="ncc-chip-text">识别中...</text>
                </view>
                <view v-else-if="form.category" class="ncc-chip" @tap="catUserEdited = true">
                  <text class="ncc-chip-text">{{ form.category }}</text>
                  <text v-if="catAutoInferred && !catUserEdited" class="ncc-chip-ai">AI</text>
                </view>
              </view>
            </view>

            <!-- 价格区域 -->
            <view class="ncc-price-block">
              <text class="ncc-price-label">购入金额</text>
              <view class="ncc-price-display">
                <text class="ncc-price-yen">¥</text>
                <input
                  v-model="form.priceStr"
                  class="ncc-price-input"
                  type="digit"
                  placeholder="0"
                />
                <text v-if="ocrDone && form.priceConf === 'low'" class="ncc-price-warn"></text>
              </view>
            </view>

            <!-- 详情网格 -->
            <view class="ncc-detail-grid">
              <view class="ncc-detail-item">
                <text class="ncc-detail-label">购入日期</text>
                <picker mode="date" :value="form.purchaseDate" @change="onDateChange">
                  <view class="ncc-detail-value" :class="{ 'ncc-placeholder': !form.purchaseDate }">
                    {{ form.purchaseDate || '点击选择' }}
                    <text v-if="ocrDone && form.dateConf === 'low'" class="ncc-detail-warn"></text>
                  </view>
                </picker>
              </view>
              <view class="ncc-detail-item">
                <view class="ncc-detail-label-row">
                  <text class="ncc-detail-label">预设寿命</text>
                  <text v-if="catAutoInferred && !lifespanUserEdited" class="ncc-detail-ai">AI</text>
                </view>
                <view class="ncc-detail-value ncc-detail-editable">
                  <input
                    v-model="form.lifespanStr"
                    class="ncc-detail-input"
                    type="number"
                    placeholder="730"
                    @input="lifespanUserEdited = true"
                  />
                  <text class="ncc-detail-unit">天</text>
                </view>
              </view>
            </view>

            <!-- 封面图（真机问题暂隐藏，见 ENABLE_ADD_PAGE_COVER） -->
            <view v-if="ENABLE_ADD_PAGE_COVER" class="ncc-cover-section" @tap="chooseCoverImage">
              <image v-if="coverImagePath" :src="coverImagePath" class="ncc-cover-thumb" mode="aspectFill" />
              <view v-else class="ncc-cover-add">
                <text class="ncc-cover-plus">+</text>
              </view>
              <text class="ncc-cover-label">{{ coverImagePath ? '更换封面' : '添加封面图' }}</text>
            </view>
          </view>
        </template>

        <!-- 旧表单已移除，统一使用确认卡片 -->

      </view>
    </scroll-view>

    <!-- 底部提交按钮 -->
    <view class="submit-bar" v-if="batchMode && entryMode === 'ocr'">
      <button
        class="submit-btn batch-submit"
        hover-class="none"
        :loading="submitting"
        :disabled="batchCheckedCount === 0 || batchProcessing"
        @tap="handleBatchSubmit"
      >
        {{ batchProcessing ? '识别中...' : '全部录入 (' + batchCheckedCount + '件)' }}
      </button>
    </view>
    <view class="submit-bar" v-else-if="showConfirmCard">
      <button
        class="submit-btn"
        hover-class="none"
        :loading="submitting"
        :disabled="submitting"
        @tap="handleSubmit"
      >
        {{ submitting ? '录入中...' : '✨ 确认录入' }}
      </button>
    </view>

    <!-- 底部安全区 -->
    <view class="safe-bottom" />

    <!-- 仪式动效 -->
    <RitualAnimation ref="ritualRef" />

    <!-- 付费墙 -->
    <PaywallModal
      v-if="showPaywall"
      :scene="paywallScene"
      @close="showPaywall = false"

    />

    <!-- 订单截图示例说明 -->
    <view v-if="showOcrExampleModal" class="ocr-example-mask" @tap="showOcrExampleModal = false">
      <view
        class="ocr-example-sheet"
        :style="{ maxHeight: ocrExampleSheetMaxPx + 'px' }"
        @tap.stop
      >
        <view class="ocr-example-grabber"></view>
        <view class="ocr-example-head">
          <view class="ocr-example-head__main">
            <view class="ocr-example-kicker">AI 识别 · 截图小贴士</view>
            <view class="ocr-example-title">什么样的订单图更合适？</view>
            <view class="ocr-example-subline">字迹清晰、含商品名与价格，识别更稳</view>
          </view>
          <view class="ocr-example-close" hover-class="ocr-example-close-hover" @tap="showOcrExampleModal = false">
            <text class="ocr-example-close-x">✕</text>
          </view>
        </view>
        <scroll-view
          scroll-y
          class="ocr-example-scroll"
          :show-scrollbar="false"
          :bounces="false"
          enable-flex
          :style="{ height: ocrExampleScrollH + 'px' }"
        >
          <view class="ocr-example-scroll-inner">
            <view class="ocr-example-callout">
              <view class="ocr-example-callout__accent"></view>
              <view class="ocr-example-callout__body">
                <text class="ocr-example-callout__text">
                  尽量截取包含商品名称、价格和订单日期的页面；订单详情或订单列表都可以，避免模糊、过暗或过裁切的图。
                </text>
              </view>
            </view>

            <view class="ocr-example-item">
              <view class="ocr-example-item__head">
                <view class="ocr-example-item__num-wrap">
                  <text class="ocr-example-item__num">01</text>
                </view>
                <view class="ocr-example-item__meta">
                  <view class="ocr-example-item-title">订单详情页</view>
                  <view class="ocr-example-item-desc">商品标题、规格、实付款、下单时间等越全越好。</view>
                </view>
              </view>
              <view class="ocr-example-frame">
                <image
                  :src="ocrExampleOrderDetail"
                  class="ocr-example-img"
                  mode="widthFix"
                  :show-menu-by-longpress="true"
                />
              </view>
            </view>

            <view class="ocr-example-item">
              <view class="ocr-example-item__head">
                <view class="ocr-example-item__num-wrap">
                  <text class="ocr-example-item__num">02</text>
                </view>
                <view class="ocr-example-item__meta">
                  <view class="ocr-example-item-title">订单列表</view>
                  <view class="ocr-example-item-desc">卡片里的店铺名、商品名、单价与件数，同样便于识别。</view>
                </view>
              </view>
              <view class="ocr-example-frame">
                <image
                  :src="ocrExampleOrderList"
                  class="ocr-example-img"
                  mode="widthFix"
                  :show-menu-by-longpress="true"
                />
              </view>
            </view>

            <view class="ocr-example-foot-space"></view>
          </view>
        </scroll-view>
        <view class="ocr-example-bottom">
          <button class="ocr-example-ok" hover-class="ocr-example-ok--hover" @tap="showOcrExampleModal = false">
            我知道了
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
declare const wx: any

import { ref, reactive, computed, watch, onUnmounted, nextTick } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import type { OcrResult } from '../../types/api'
import { cloudApi } from '../../api/cloud'
import { useAssetStore } from '../../stores/useAssetStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useMembershipStore, type PaywallScene } from '../../stores/useMembershipStore'
import { getDefaultLifespan } from '../../utils/categories'
import { uploadAssetImage } from '../../api/storage'
import RitualAnimation from '../../components/ui/RitualAnimation.vue'
import PaywallModal from '../../components/ui/PaywallModal.vue'
import dayjs from 'dayjs'
import ocrExampleOrderDetail from '../../static/help/ocr-example-order-detail.png'
import ocrExampleOrderList from '../../static/help/ocr-example-order-list.png'

/** 真机封面上传不稳定，暂关闭录入页封面；改 true 可恢复 */
const ENABLE_ADD_PAGE_COVER = false

const assetStore = useAssetStore()
const authStore = useAuthStore()
const membershipStore = useMembershipStore()
const submitting = ref(false)
const ritualRef = ref<InstanceType<typeof RitualAnimation> | null>(null)

const catInferring = ref(false)
const catAutoInferred = ref(false)
const catUserEdited = ref(false)
const lifespanUserEdited = ref(false)
let catInferTimer: ReturnType<typeof setTimeout> | null = null

// ── 录入模式 ──
const entryMode = ref<'ocr' | 'text'>('text')

// ── 自然语言录入 ──
const nlText = ref('')
const nlParsing = ref(false)
const nlParseDone = ref(false)
const nlPlaceholder = '例如：去年3月花了3000买了个iPad Pro'
const nlExamples = [
  '去年3月花了3000买了个iPad Pro，用了快两年了',
  '上个月买了双Nike跑鞋，花了899，预计穿3年',
  '前年双十一买的戴森吸尘器，大概2500',
  '2022年买的索尼降噪耳机 WH-1000XM5，3299，现在还在用',
  '今年618入手了小米扫地机器人，1999，家里用的',
]

// ── 批量识别 ──
interface BatchItem {
  filePath: string
  result: (OcrResult & { category?: string }) | null
  error: boolean
  processing: boolean
  checked: boolean
}
const batchMode = ref(false)
const batchItems = ref<BatchItem[]>([])
const batchProcessing = ref(false)
const batchCheckedCount = computed(() => batchItems.value.filter(b => b.checked && b.result && !b.error).length)
const batchAllDone = computed(() => batchItems.value.length > 0 && batchItems.value.every(b => !b.processing))
const batchSuccessCount = computed(() => batchItems.value.filter(b => b.result && !b.error).length)
const batchFailCount = computed(() => batchItems.value.filter(b => b.error).length)

// ── 单张 OCR ──
const ocrFilePath = ref('')
const recognizing = ref(false)
const ocrDone = ref(false)
const ocrFailed = ref(false)

const ocrStageIdx = ref(0)
const ocrProgress = ref(0)
const ocrTipIdx = ref(0)
let tipTimer: ReturnType<typeof setInterval> | null = null
let progressTimer: ReturnType<typeof setInterval> | null = null

const STAGE_MAP: Record<string, { idx: number; target: number; text: string }> = {
  compress: { idx: 0, target: 20, text: '正在压缩图片...' },
  upload:   { idx: 1, target: 40, text: '正在读取图片数据...' },
  analyze:  { idx: 2, target: 95, text: 'AI 正在识别商品信息...' },
  parse:    { idx: 3, target: 98, text: '即将完成...' },
}

const ANALYZE_TEXTS = [
  'AI 正在识别商品信息...',
  '正在提取价格和日期...',
  '正在辨认商品名称...',
  '正在核对订单详情...',
  '快要好了，再等一下...',
  'AI 正在仔细分析...',
]

const OCR_TIPS = [
  '支持淘宝、京东、拼多多等主流平台',
  '截图越清晰，识别越准确',
  '识别完成后可以手动修改信息',
  '小提示：截取完整的订单详情页效果更好',
]

const analyzeTextIdx = ref(0)
let analyzeTextTimer: ReturnType<typeof setInterval> | null = null

const ocrStageText = computed(() => {
  if (ocrStageIdx.value === 2) return ANALYZE_TEXTS[analyzeTextIdx.value % ANALYZE_TEXTS.length]
  const stages = Object.values(STAGE_MAP)
  return stages[ocrStageIdx.value]?.text || 'AI 正在识别...'
})

const ocrTip = computed(() => OCR_TIPS[ocrTipIdx.value % OCR_TIPS.length])

function startOcrTimers() {
  ocrTipIdx.value = Math.floor(Math.random() * OCR_TIPS.length)
  tipTimer = setInterval(() => {
    ocrTipIdx.value = (ocrTipIdx.value + 1) % OCR_TIPS.length
  }, 2500)
}

function stopOcrTimers() {
  if (tipTimer) { clearInterval(tipTimer); tipTimer = null }
  if (progressTimer) { clearInterval(progressTimer); progressTimer = null }
  if (analyzeTextTimer) { clearInterval(analyzeTextTimer); analyzeTextTimer = null }
}

function onOcrStage(stage: string) {
  const info = STAGE_MAP[stage]
  if (!info) return
  ocrStageIdx.value = info.idx
  if (progressTimer) clearInterval(progressTimer)
  if (analyzeTextTimer) { clearInterval(analyzeTextTimer); analyzeTextTimer = null }

  const target = info.target
  if (stage === 'analyze') {
    analyzeTextIdx.value = 0
    analyzeTextTimer = setInterval(() => {
      analyzeTextIdx.value++
    }, 2800)
    progressTimer = setInterval(() => {
      const remaining = target - ocrProgress.value
      if (remaining > 1) {
        ocrProgress.value += Math.max(0.3, remaining * 0.04)
      }
    }, 200)
  } else {
    progressTimer = setInterval(() => {
      if (ocrProgress.value < target) {
        ocrProgress.value += 2
      } else if (progressTimer) {
        clearInterval(progressTimer)
        progressTimer = null
      }
    }, 50)
  }
}

onUnmounted(() => {
  stopOcrTimers()
  if (catInferTimer) { clearTimeout(catInferTimer); catInferTimer = null }
})

const coverImagePath = ref('')
const errors = reactive({ name: '', price: '' })
const showPaywall = ref(false)
const paywallScene = ref<PaywallScene>('asset_limit')
const showOcrExampleModal = ref(false)
/** 真机 scroll-y 必须明确高度（px）；滚动区过大时会把底栏顶出屏外，预留须宁大勿小 */
const ocrExampleScrollH = ref(460)
/** 弹层总高不超过可视区，避免 iOS 上整页溢出 */
const ocrExampleSheetMaxPx = ref(600)

function refreshOcrExampleScrollHeight() {
  try {
    const info = uni.getWindowInfo()
    const winH = info.windowHeight
    const winW = info.windowWidth
    const safeB = info.safeAreaInsets?.bottom ?? 0
    const rpxPx = winW / 750

    ocrExampleSheetMaxPx.value = Math.floor(winH * 0.96)

    // 抓手 + 标题区 + 底栏（略收紧，把垂直空间尽量让给滚动区）
    const chromeRpx = 52 + 340 + 360
    const chromePx = chromeRpx * rpxPx
    let h = winH - chromePx - safeB - 10
    // 滚动区最高约屏高 68%，示例图一屏多看一些
    h = Math.min(h, winH * 0.68)
    h = Math.max(280, h)
    ocrExampleScrollH.value = Math.floor(h)
  } catch {
    ocrExampleScrollH.value = 420
    ocrExampleSheetMaxPx.value = 600
  }
}

function openOcrExampleModal() {
  refreshOcrExampleScrollHeight()
  showOcrExampleModal.value = true
  void nextTick(() => {
    refreshOcrExampleScrollHeight()
  })
}

watch(showOcrExampleModal, (open) => {
  if (open) {
    void nextTick(() => refreshOcrExampleScrollHeight())
  }
})

type ConfLevel = 'high' | 'low'

const form = reactive({
  name: '',
  nameConf: 'high' as ConfLevel,
  priceStr: '',
  priceConf: 'high' as ConfLevel,
  purchaseDate: dayjs().format('YYYY-MM-DD'),
  dateConf: 'high' as ConfLevel,
  category: '',
  lifespanStr: '730',
})

const overallConfidence = computed<ConfLevel>(() => {
  if (form.nameConf === 'low' || form.priceConf === 'low' || form.dateConf === 'low') return 'low'
  return 'high'
})

const showConfirmCard = computed(() => {
  if (entryMode.value === 'text') return nlParseDone.value
  if (batchMode.value) return false
  return ocrDone.value && !ocrFailed.value
})

function switchEntryMode(mode: 'ocr' | 'text') {
  if (recognizing.value || nlParsing.value) return
  // 从已完成的 NL 解析切回 OCR 时，清空 NL 填入的数据，避免污染 OCR 确认卡片
  if (mode === 'ocr' && nlParseDone.value) {
    resetNlParse()
  }
  entryMode.value = mode
}

function handleUploadTap() {
  if (recognizing.value) return
  if (!membershipStore.canUseAiOcr()) {
    paywallScene.value = 'ai_ocr_limit'
    showPaywall.value = true
    return
  }
  uni.chooseImage({
    count: 5,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) {
      const paths = res.tempFilePaths as string[]
      if (paths.length > 1) {
        startBatch(paths)
      } else {
        ocrFilePath.value = paths[0]
        runOcr()
      }
    },
    fail(err: any) {
      if (!err.errMsg?.includes('cancel')) {
        uni.showToast({ title: '图片选择失败，请重试', icon: 'none' })
      }
    },
  })
}

async function ocrOneItem(idx: number) {
  const item = batchItems.value[idx]
  if (item.result || (item.error && !item.processing)) return idx + 1
  item.processing = true
  try {
    const results = await cloudApi.aiOcr(item.filePath)
    item.result = results[0]
    item.checked = true
    item.processing = false
    membershipStore.incrementAiOcrCount()
    if (results.length > 1) {
      const extras: BatchItem[] = results.slice(1).map(r => ({
        filePath: item.filePath,
        result: r,
        error: false,
        processing: false,
        checked: true,
      }))
      batchItems.value.splice(idx + 1, 0, ...extras)
    }
  } catch {
    item.error = true
    item.checked = false
    item.processing = false
  }
  return idx + 1
}

async function processBatchFrom(startIdx: number) {
  batchProcessing.value = true
  let i = startIdx
  while (i < batchItems.value.length) {
    i = await ocrOneItem(i)
  }
  batchProcessing.value = false
}

async function startBatch(filePaths: string[]) {
  batchMode.value = true
  batchItems.value = filePaths.map(fp => ({
    filePath: fp,
    result: null,
    error: false,
    processing: false,
    checked: true,
  }))
  await processBatchFrom(0)
}

function addMoreImages() {
  const uniqueImages = new Set(batchItems.value.map(b => b.filePath)).size
  const remaining = 5 - uniqueImages
  if (remaining <= 0) return
  uni.chooseImage({
    count: remaining,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) {
      const newPaths = res.tempFilePaths as string[]
      const newItems: BatchItem[] = newPaths.map(fp => ({
        filePath: fp,
        result: null,
        error: false,
        processing: false,
        checked: true,
      }))
      batchItems.value.push(...newItems)
      processBatchFrom(batchItems.value.length - newItems.length)
    },
  })
}

function toggleBatchItem(idx: number) {
  const item = batchItems.value[idx]
  if (item.error) return
  item.checked = !item.checked
}

async function retryBatchItem(idx: number) {
  const item = batchItems.value[idx]
  if (!item.error || item.processing) return
  item.error = false
  item.result = null
  await ocrOneItem(idx)
}

async function handleBatchSubmit() {
  const items = batchItems.value.filter(b => b.checked && b.result && !b.error)
  if (items.length === 0) return
  submitting.value = true
  let successCount = 0
  try {
    for (const item of items) {
      const r = item.result!
      await assetStore.createAsset({
        name: r.name.value || '未命名物品',
        purchase_price: parseFloat(r.price.value) || 0,
        purchase_date: r.purchaseDate.value || dayjs().format('YYYY-MM-DD'),
        category: r.category || undefined,
        preset_lifespan_days: getDefaultLifespan(r.category || ''),
        source: 'ai_ocr',
      })
      successCount++
    }
  } catch { /* partial success is fine */ }
  if (successCount > 0) {
    uni.vibrateShort({ type: 'heavy' })
    await ritualRef.value?.trigger()
    uni.showToast({ title: `成功录入 ${successCount} 件物品`, icon: 'success' })
    setTimeout(() => uni.navigateBack(), 800)
  } else {
    submitting.value = false
    uni.showToast({ title: '录入失败，请重试', icon: 'none' })
  }
}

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
    const result = await cloudApi.aiTextParse(text)
    membershipStore.incrementAiOcrCount()
    form.name = result.name.value
    form.nameConf = result.name.level as ConfLevel
    form.priceStr = result.price.value
    form.priceConf = result.price.level as ConfLevel
    if (result.purchaseDate.value) {
      form.purchaseDate = result.purchaseDate.value
    }
    form.dateConf = result.purchaseDate.level as ConfLevel
    if (result.category) {
      form.category = result.category
      form.lifespanStr = String(getDefaultLifespan(result.category))
      catAutoInferred.value = true
    }
    ocrDone.value = true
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
  ocrDone.value = false
  form.name = ''
  form.priceStr = ''
  form.purchaseDate = dayjs().format('YYYY-MM-DD')
  form.category = ''
  form.lifespanStr = '730'
  form.nameConf = 'high'
  form.priceConf = 'high'
  form.dateConf = 'high'
  catAutoInferred.value = false
  catUserEdited.value = false
  lifespanUserEdited.value = false
  coverImagePath.value = ''
}

async function runOcr() {
  recognizing.value = true
  ocrDone.value = false
  ocrFailed.value = false
  ocrStageIdx.value = 0
  ocrProgress.value = 0
  startOcrTimers()
  try {
    const results = await cloudApi.aiOcr(ocrFilePath.value, onOcrStage)
    ocrProgress.value = 100
    ocrStageIdx.value = 3
    membershipStore.incrementAiOcrCount()

    if (results.length > 1) {
      batchMode.value = true
      batchItems.value = results.map(r => ({
        filePath: ocrFilePath.value,
        result: r,
        error: false,
        processing: false,
        checked: true,
      }))
      await new Promise(r => setTimeout(r, 400))
      ocrDone.value = true
      recognizing.value = false
      stopOcrTimers()
      return
    }

    const result = results[0]
    form.name = result.name.value
    form.nameConf = result.name.level as ConfLevel
    form.priceStr = result.price.value
    form.priceConf = result.price.level as ConfLevel
    if (result.purchaseDate.value) {
      form.purchaseDate = result.purchaseDate.value
    }
    form.dateConf = result.purchaseDate.level as ConfLevel
    if (result.category) {
      form.category = result.category
      form.lifespanStr = String(getDefaultLifespan(result.category))
      catAutoInferred.value = true
    }
    await new Promise(r => setTimeout(r, 400))
    ocrDone.value = true
  } catch (e: any) {
    console.error('[OCR] 识别失败:', e?.message || e)
    ocrFailed.value = true
    uni.showToast({ title: '识别失败，可手动填写', icon: 'none' })
  } finally {
    stopOcrTimers()
    recognizing.value = false
  }
}

function retryOcr() {
  if (ocrFilePath.value) runOcr()
}

function onDateChange(e: any) {
  form.purchaseDate = e.detail.value
}

watch(() => form.name, (newName) => {
  if (catUserEdited.value) return
  if (catInferTimer) clearTimeout(catInferTimer)
  const trimmed = newName.trim()
  if (trimmed.length < 2) {
    form.category = ''
    catAutoInferred.value = false
    return
  }
  catInferring.value = true
  catInferTimer = setTimeout(async () => {
    if (catUserEdited.value) { catInferring.value = false; return }
    try {
      const result = await cloudApi.inferCategory(trimmed)
      if (!catUserEdited.value && result.category) {
        form.category = result.category
        catAutoInferred.value = true
        if (!lifespanUserEdited.value) {
          form.lifespanStr = String(result.lifespanDays)
        }
      }
    } catch { /* ignore */ }
    catInferring.value = false
  }, 600)
})

function chooseCoverImage() {
  if (!ENABLE_ADD_PAGE_COVER) return
  if (!membershipStore.canUploadCover()) {
    paywallScene.value = 'cover_image'
    showPaywall.value = true
    return
  }
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success(res) { coverImagePath.value = res.tempFilePaths[0] },
  })
}

function validate(): boolean {
  errors.name = form.name.trim() ? '' : '请填写名称'
  const price = parseFloat(form.priceStr)
  const hasValidPrice = form.priceStr !== '' && !isNaN(price) && price >= 0

  if (!hasValidPrice) {
    errors.price = '请填写有效的金额'
  } else {
    errors.price = ''
  }
  return !errors.name && !errors.price
}


async function handleSubmit() {
  if (!validate()) {
    uni.showToast({ title: errors.name || errors.price || '请完善信息', icon: 'none' })
    return
  }
  if (!membershipStore.canAddAsset(assetStore.priceAssets.length)) {
    paywallScene.value = 'asset_limit'
    showPaywall.value = true
    return
  }
  submitting.value = true
  try {
    let imageUrl: string | null = null
    if (ENABLE_ADD_PAGE_COVER && coverImagePath.value) {
      try {
        uni.showLoading({ title: '上传图片...', mask: true })
        imageUrl = await uploadAssetImage(
          coverImagePath.value,
          authStore.userId,
        )
        uni.hideLoading()
      } catch {
        uni.hideLoading()
        uni.showToast({ title: '图片上传失败，将跳过', icon: 'none', duration: 2000 })
      }
    }

    const price = parseFloat(form.priceStr)
    const hasValidPrice = form.priceStr !== '' && !isNaN(price) && price >= 0

    await assetStore.createAsset({
      name: form.name.trim(),
      purchase_price: hasValidPrice ? price : null,
      purchase_date: form.purchaseDate || null,
      category: form.category || undefined,
      preset_lifespan_days: hasValidPrice ? (parseInt(form.lifespanStr) || 730) : null,
      image_url: imageUrl,
      is_shared: false,
      family_id: null,
      expiry_date: null,
      expiry_type: null,
      expiry_remind_days: null,
      source: entryMode.value === 'ocr' ? 'ai_ocr' : 'ai_text',
    })
    uni.vibrateShort({ type: 'heavy' })
    await ritualRef.value?.trigger()
    uni.navigateBack()
  } catch (e: any) {
    submitting.value = false
    uni.showToast({ title: e?.message || '保存失败，请重试', icon: 'none' })
  }
}

onShareAppMessage(() => ({
  title: '录入资产 — 数数家当，轻松管理你的物品',
  path: '/pages/add/index',
}))

onShareTimeline(() => ({
  title: '录入资产 — 数数家当，轻松管理你的物品',
}))
</script>

<style lang="scss" scoped>
.add-page {
  min-height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
}

.form-scroll {
  flex: 1;
  width: 100%;
  box-sizing: border-box;
}

.entry-tabs-bar {
  flex-shrink: 0;
  width: 100%;
  box-sizing: border-box;
  padding: $spacing-md $spacing-page $spacing-lg;
  background-color: $color-bg-base;
  z-index: 2;
}

.entry-tab-hover {
  opacity: 0.92;
}

.form-body {
  padding: 0 $spacing-page 160rpx;
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
}

/* ══════════ AI 上传区 ══════════ */
.upload-card {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-height: 300rpx;
  border-radius: $radius-card;
  background-color: $color-bg-card;
  box-shadow: $card-shadow;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 48rpx 20rpx;

  &:active { opacity: 0.85; transition: opacity 0.15s; }
}

.upload-icon-wrap {
  position: relative;
  margin-bottom: 24rpx;
}

.ul-camera {
  position: relative;
  width: 96rpx;
  height: 72rpx;
  border: 4rpx solid $color-sage;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(88, 129, 87, 0.06);
}
.ul-bump {
  position: absolute;
  top: -14rpx;
  left: 50%;
  margin-left: -18rpx;
  width: 36rpx;
  height: 14rpx;
  background-color: $color-bg-card;
  border: 4rpx solid $color-sage;
  border-bottom: none;
  border-radius: 7rpx 7rpx 0 0;
}
.ul-lens-outer {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  border: 4rpx solid $color-sage;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ul-lens-inner {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background-color: $color-sage;
  opacity: 0.4;
}
.ul-arrow {
  position: absolute;
  top: -22rpx;
  right: -18rpx;
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background-color: $color-sage;
  display: flex;
  align-items: center;
  justify-content: center;
}
.arrow-text {
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  line-height: 1;
  margin-top: -2rpx;
}

.upload-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $color-text-primary;
}
.upload-sub {
  font-size: $font-small;
  color: $color-text-secondary;
  margin-top: 8rpx;
}

.upload-foot-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6rpx;
  margin-top: $spacing-sm;
  padding: 16rpx 12rpx;
  box-sizing: border-box;
}
.upload-foot-hint--hover {
  opacity: 0.82;
}
.upload-foot-hint__muted {
  font-size: 24rpx;
  color: $color-text-secondary;
}
.upload-foot-hint__link {
  font-size: 24rpx;
  font-weight: 600;
  color: $color-forest;
  text-decoration: underline;
  text-underline-offset: 4rpx;
}
.upload-foot-hint__arrow {
  font-size: 24rpx;
  font-weight: 600;
  color: $color-sage;
}

/* 订单截图示例弹层 */
.ocr-example-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(35, 38, 36, 0.48);
  backdrop-filter: blur(4px);
  z-index: 99990;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  animation: ocrExMaskIn 0.22s ease-out;
}
@keyframes ocrExMaskIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes ocrExSheetUp {
  from {
    transform: translateY(40rpx);
    opacity: 0.94;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
.ocr-example-sheet {
  width: 100%;
  max-height: 96vh;
  background: linear-gradient(180deg, #faf9f7 0%, $color-bg-card 18%, $color-bg-card 100%);
  border-radius: 32rpx 32rpx 0 0;
  display: flex;
  flex-direction: column;
  box-shadow: 0 -16rpx 48rpx rgba(0, 0, 0, 0.14);
  animation: ocrExSheetUp 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  overflow: hidden;
  min-height: 0;
}
.ocr-example-grabber {
  width: 72rpx;
  height: 10rpx;
  border-radius: 5rpx;
  background: rgba(0, 0, 0, 0.1);
  margin: 16rpx auto 8rpx;
  flex-shrink: 0;
}
.ocr-example-head {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  padding: 8rpx 28rpx 20rpx;
  background: linear-gradient(180deg, rgba(58, 90, 64, 0.06) 0%, transparent 100%);
}
.ocr-example-head__main {
  flex: 1;
  min-width: 0;
}
.ocr-example-kicker {
  font-size: 22rpx;
  font-weight: 600;
  color: $color-sage;
  letter-spacing: 0.08em;
  margin-bottom: 10rpx;
}
.ocr-example-title {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-text-primary;
  line-height: 1.35;
  letter-spacing: 0.02em;
}
.ocr-example-subline {
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.45;
  color: $color-text-secondary;
}
.ocr-example-close {
  flex-shrink: 0;
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.7);
  border: 1rpx solid rgba(0, 0, 0, 0.06);
  box-shadow: $shadow-flat;
}
.ocr-example-close-hover {
  background: rgba(0, 0, 0, 0.04);
}
.ocr-example-close-x {
  font-size: 26rpx;
  color: $color-text-secondary;
  font-weight: 300;
}
/* 高度由 :style 绑定 px，真机才可稳定滚动；勿再用 flex:1+height:0+vh */
.ocr-example-scroll {
  width: 100%;
  box-sizing: border-box;
  padding: 8rpx 28rpx 0;
}
.ocr-example-scroll-inner {
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 8rpx;
}
.ocr-example-callout {
  display: flex;
  gap: 0;
  margin-bottom: 28rpx;
  border-radius: $radius-md;
  overflow: hidden;
  background: rgba(58, 90, 64, 0.05);
  border: 1rpx solid rgba(58, 90, 64, 0.1);
}
.ocr-example-callout__accent {
  width: 8rpx;
  flex-shrink: 0;
  background: linear-gradient(180deg, $color-sage 0%, $color-forest 100%);
}
.ocr-example-callout__body {
  flex: 1;
  padding: 20rpx 22rpx;
}
.ocr-example-callout__text {
  font-size: 26rpx;
  line-height: 1.6;
  color: $color-text-secondary;
}
.ocr-example-item {
  margin-bottom: 40rpx;
}
.ocr-example-item__head {
  display: flex;
  gap: 18rpx;
  align-items: flex-start;
  margin-bottom: 18rpx;
}
.ocr-example-item__num-wrap {
  flex-shrink: 0;
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: linear-gradient(145deg, rgba(58, 90, 64, 0.12), rgba(88, 129, 87, 0.08));
  border: 1rpx solid rgba(58, 90, 64, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
}
.ocr-example-item__num {
  font-size: 26rpx;
  font-weight: 800;
  color: $color-forest;
  font-variant-numeric: tabular-nums;
}
.ocr-example-item__meta {
  flex: 1;
  min-width: 0;
  padding-top: 2rpx;
}
.ocr-example-item-title {
  font-size: 30rpx;
  font-weight: 700;
  color: $color-text-primary;
  margin-bottom: 8rpx;
  line-height: 1.3;
}
.ocr-example-item-desc {
  font-size: 24rpx;
  line-height: 1.5;
  color: $color-text-secondary;
}
.ocr-example-frame {
  border-radius: 20rpx;
  padding: 12rpx;
  box-sizing: border-box;
  background: linear-gradient(145deg, #ffffff 0%, #f0eeea 100%);
  border: 1rpx solid rgba(58, 90, 64, 0.1);
  box-shadow:
    inset 0 1rpx 0 rgba(255, 255, 255, 0.9),
    0 8rpx 28rpx rgba(58, 90, 64, 0.08);
  overflow: hidden;
}
.ocr-example-img {
  display: block;
  width: 100%;
  border-radius: 12rpx;
  vertical-align: top;
  /* 避免 iOS 下图宽与容器亚像素差导致横向溢出条 */
  max-width: 100%;
}
.ocr-example-foot-space {
  height: 32rpx;
}
.ocr-example-bottom {
  flex-shrink: 0;
  padding: 24rpx 28rpx 20rpx;
  padding-bottom: calc(28rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(36rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, transparent 0%, rgba(245, 243, 238, 0.95) 30%);
  border-top: 1rpx solid rgba(218, 215, 205, 0.8);
}
.ocr-example-ok {
  width: 100%;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: 46rpx;
  background: linear-gradient(165deg, $color-forest 0%, #2d4832 100%) !important;
  color: $color-white !important;
  font-size: 30rpx;
  font-weight: 700;
  letter-spacing: 0.12em;
  border: none;
  box-shadow: 0 12rpx 28rpx rgba(58, 90, 64, 0.25);
  &::after {
    border: none;
  }
}
.ocr-example-ok--hover {
  opacity: 0.92;
}

/* 内层栈：裁剪原生 image 右侧溢出，保证遮罩与图片左右对称（依赖父级圆角 + overflow） */
.upload-stack {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
}

.upload-preview {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.upload-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ocr-progress-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
  width: 80%;
}

.ocr-progress-bar {
  width: 100%;
  height: 8rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4rpx;
  overflow: hidden;
}
.ocr-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #7BC67E, #A8F0A8);
  border-radius: 4rpx;
  transition: width 0.4s ease-out;
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -60%;
    width: 40%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
    animation: progress-shimmer 1.8s ease-in-out infinite;
  }
}

@keyframes progress-shimmer {
  0%   { left: -60%; }
  100% { left: 160%; }
}

.ocr-stage-row {
  display: flex;
  gap: 16rpx;
}
.ocr-stage-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  transition: all 0.3s;

  &.active {
    background: #A8F0A8;
    box-shadow: 0 0 8rpx rgba(168, 240, 168, 0.6);
  }
}

.ocr-stage-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
  text-align: center;
  animation: text-breathe 2.5s ease-in-out infinite;
}

@keyframes text-breathe {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.65; }
}
.ocr-tip-text {
  color: rgba(255, 255, 255, 0.6);
  font-size: 22rpx;
  text-align: center;
  animation: tipFade 2.5s ease-in-out infinite;
}

@keyframes tipFade {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.upload-result-bar {
  position: absolute;
  bottom: 0;
  left: 0; right: 0;
  padding: 20rpx 24rpx;
  animation: slideUp 0.3s ease-out;

  background: linear-gradient(135deg, rgba(58, 90, 64, 0.85), rgba(46, 74, 51, 0.9));

  &.result-fail {
    background: linear-gradient(135deg, rgba(180, 60, 60, 0.85), rgba(140, 40, 40, 0.9));
  }
}

.result-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.result-icon {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: rgba(255, 180, 180, 0.3);
  color: #FFB4B4;
  font-size: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 36rpx;
  text-align: center;

  &.success-icon {
    background: rgba(168, 240, 168, 0.3);
    color: #A8F0A8;
  }
}

.result-text {
  font-size: $font-small;
  font-weight: 500;
  &.success { color: #d4f5d4; }
  &.fail { color: #ffd4d4; }
}

@keyframes slideUp {
  from { transform: translateY(100%); opacity: 0; }
  to   { transform: translateY(0);    opacity: 1; }
}

/* ── 重试行 ── */
.retry-row {
  display: flex;
  justify-content: center;
  margin-top: -16rpx;
}
.retry-link {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 500;
}

/* ── 置信度 ── */
.conf-indicator {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 20rpx;
  background-color: $color-bg-card;
  border-radius: $radius-md;
}
.conf-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.conf-dot-ok   { background-color: $color-sage; }
.conf-dot-warn { background-color: #D4956A; }
.conf-label {
  font-size: $font-small;
  color: $color-text-secondary;
  font-weight: 500;
}

/* ══════════ 底部提交 ══════════ */
.submit-bar {
  position: fixed;
  bottom: env(safe-area-inset-bottom);
  left: 0; right: 0;
  padding: $spacing-md $spacing-page;
  background: linear-gradient(to top, $color-bg-base 80%, transparent);
}
.submit-btn {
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
  &::after { border: none; }
  &[disabled] { opacity: 0.5; }
}

.safe-bottom {
  height: env(safe-area-inset-bottom);
}

/* ══════════ 录入方式 Tab ══════════ */
.entry-tabs {
  display: flex;
  gap: $spacing-sm;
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

/* ══════════ 批量识别结果 ══════════ */
.batch-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 0 4rpx;
  gap: $spacing-sm;
}
.batch-header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6rpx;
}
.batch-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}
.batch-count {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 500;
}
.batch-example-hint {
  font-size: 20rpx;
  font-weight: 600;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  color: $color-forest;
  background: rgba(255, 255, 255, 0.75);
  border: 1rpx solid rgba(58, 90, 64, 0.14);
  box-shadow: 0 2rpx 10rpx rgba(58, 90, 64, 0.06);
}

/* ── 完成摘要横幅 ── */
.batch-summary {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: 16rpx 24rpx;
  border-radius: $radius-md;
  background: linear-gradient(135deg, rgba(58, 90, 64, 0.08), rgba(88, 129, 87, 0.06));
  border: 1rpx solid rgba(58, 90, 64, 0.15);
  animation: summarySlideIn 0.4s ease-out;

  &.has-fail {
    background: linear-gradient(135deg, rgba(58, 90, 64, 0.06), rgba(200, 80, 60, 0.04));
  }
}
.batch-summary-text {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 600;
}
.batch-summary-fail {
  font-size: $font-small;
  color: $color-alert;
  font-weight: 500;
}

@keyframes summarySlideIn {
  from { opacity: 0; transform: translateY(-16rpx); }
  to   { opacity: 1; transform: translateY(0); }
}

/* ── 批量卡片 ── */
.batch-card {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-md;
  border-radius: $radius-card;
  background-color: $color-bg-card;
  box-shadow: $card-shadow;
  transition: all 0.3s ease;
  border: 2rpx solid transparent;

  &.unchecked {
    opacity: 0.5;
    border-color: transparent;
  }

  &.card-success {
    animation: cardSuccessFlash 0.6s ease-out;
    border-color: rgba(58, 90, 64, 0.2);
  }

  &.card-fail {
    animation: cardFailShake 0.5s ease-out;
    border-color: rgba(200, 80, 60, 0.25);
    background-color: rgba(200, 80, 60, 0.03);
  }
}

@keyframes cardSuccessFlash {
  0%   { box-shadow: $card-shadow; border-color: transparent; }
  30%  { box-shadow: 0 0 24rpx 4rpx rgba(58, 90, 64, 0.2); border-color: rgba(58, 90, 64, 0.35); }
  100% { box-shadow: $card-shadow; border-color: rgba(58, 90, 64, 0.2); }
}

@keyframes cardFailShake {
  0%, 100% { transform: translateX(0); }
  15%, 55% { transform: translateX(-6rpx); }
  35%, 75% { transform: translateX(6rpx); }
}

/* ── 缩略图 + 状态角标 ── */
.batch-thumb-wrap {
  position: relative;
  flex-shrink: 0;
  width: 120rpx;
  height: 120rpx;
}
.batch-thumb {
  width: 100%;
  height: 100%;
  border-radius: $radius-md;
}

.thumb-badge {
  position: absolute;
  bottom: -6rpx;
  right: -6rpx;
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid $color-bg-card;
}
.thumb-badge-icon {
  font-size: 20rpx;
  font-weight: 700;
  line-height: 1;
  text-align: center;
}
.success-badge {
  background-color: $color-forest;
  animation: badgePop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);

  .thumb-badge-icon { color: #fff; }
}
.fail-badge {
  background-color: $color-alert;
  animation: badgePop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);

  .thumb-badge-icon { color: #fff; }
}
.processing-badge {
  background-color: rgba(88, 129, 87, 0.15);
}
.processing-spinner {
  width: 20rpx;
  height: 20rpx;
  border: 3rpx solid rgba(88, 129, 87, 0.3);
  border-top-color: $color-sage;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes badgePop {
  0%   { transform: scale(0); }
  100% { transform: scale(1); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ── 内容区 ── */
.batch-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.card-success .batch-info {
  animation: contentFadeIn 0.4s ease-out;
}

@keyframes contentFadeIn {
  from { opacity: 0; transform: translateX(12rpx); }
  to   { opacity: 1; transform: translateX(0); }
}

.batch-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.batch-meta {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}
.batch-price {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 600;
}
.batch-date {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.batch-loading {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.batch-dot-anim {
  display: flex;
  gap: 6rpx;
}
.bdot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background-color: $color-sage;
  animation: dotPulse 1.2s ease-in-out infinite;

  &:nth-child(2) { animation-delay: 0.2s; }
  &:nth-child(3) { animation-delay: 0.4s; }
}
@keyframes dotPulse {
  0%, 100% { opacity: 0.3; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.2); }
}

.batch-category-tag {
  display: inline-block;
  align-self: flex-start;
  font-size: 20rpx;
  color: $color-forest;
  background-color: rgba(58, 90, 64, 0.08);
  padding: 2rpx 12rpx;
  border-radius: $radius-full;
  margin-top: 2rpx;
}

.batch-loading-text, .batch-wait-text {
  font-size: $font-small;
  color: $color-text-secondary;
}
.batch-error-text {
  font-size: $font-small;
  color: $color-alert;
  font-weight: 500;
}

/* ── 重试按钮 ── */
.batch-retry {
  margin-top: 4rpx;
}
.batch-retry-text {
  font-size: 22rpx;
  color: $color-forest;
  font-weight: 500;
  text-decoration: underline;
}

/* ── 选择框 ── */
.batch-checkbox {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}
.checkbox-box {
  width: 44rpx;
  height: 44rpx;
  border-radius: 10rpx;
  border: 3rpx solid $color-mist;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  background-color: transparent;

  &.checked {
    background-color: $color-forest;
    border-color: $color-forest;
    animation: checkPop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
}
.checkbox-mark {
  color: #fff;
  font-size: 24rpx;
  font-weight: 700;
  line-height: 1;
}
.checkbox-label {
  font-size: 18rpx;
  color: $color-text-secondary;
}

@keyframes checkPop {
  0%   { transform: scale(0.7); }
  100% { transform: scale(1); }
}

/* ── 添加更多 ── */
.batch-add-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  border-radius: $radius-card;
  border: 2rpx dashed $color-mist;
  background-color: $color-bg-card;
}
.batch-add-text {
  font-size: $font-small;
  color: $color-sage;
  font-weight: 500;
}

.batch-submit {
  background-color: $color-forest;
}

/* ══════════ 一句话录入 ══════════ */
.nl-card {
  border-radius: $radius-card;
  background-color: $color-bg-card;
  box-shadow: $card-shadow;
  padding: $spacing-lg;
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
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

.voice-hint {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.nl-examples {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}
.nl-examples-title {
  font-size: $font-small;
  color: $color-text-secondary;
  font-weight: 500;
}
.nl-example-chip {
  padding: $spacing-xs $spacing-md;
  border-radius: $radius-full;
  background-color: rgba(58, 90, 64, 0.06);
  border: 1rpx solid rgba(58, 90, 64, 0.15);
  align-self: flex-start;

  text {
    font-size: 24rpx;
    color: $color-forest;
  }

  &:active {
    background-color: rgba(58, 90, 64, 0.12);
  }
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
  margin-top: $spacing-xs;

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

/* ── 顶部状态条 ── */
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
.ncc-name-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.ncc-warn-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #D4956A;
  flex-shrink: 0;
  box-shadow: 0 0 8rpx rgba(212, 149, 106, 0.5);
}
.ncc-name-input {
  flex: 1;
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
.ncc-chip-loading {
  background-color: rgba(0, 0, 0, 0.04);
  .ncc-chip-text { color: $color-text-secondary; }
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

/* ── 价格 ── */
.ncc-price-block {
  padding: 4rpx 28rpx 24rpx;
  display: flex;
  align-items: baseline;
  gap: 12rpx;
}
.ncc-price-label {
  font-size: 22rpx;
  color: $color-text-secondary;
  font-weight: 500;
  flex-shrink: 0;
}
.ncc-price-display {
  display: flex;
  align-items: baseline;
  gap: 4rpx;
  flex: 1;
}
.ncc-price-yen {
  font-size: 28rpx;
  font-weight: 700;
  color: $color-text-primary;
  line-height: 1;
}
.ncc-price-input {
  flex: 1;
  font-size: 48rpx;
  font-weight: 800;
  color: $color-text-primary;
  border: none;
  background: transparent;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.ncc-price-warn {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background-color: #D4956A;
  flex-shrink: 0;
  margin-left: 8rpx;
  align-self: center;
}

/* ── 详情网格 ── */
.ncc-detail-grid {
  display: flex;
  gap: 1rpx;
  background-color: rgba(0, 0, 0, 0.04);
  border-top: 1rpx solid rgba(0, 0, 0, 0.04);
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.04);
}
.ncc-detail-item {
  flex: 1;
  padding: 20rpx 28rpx;
  background-color: $color-bg-card;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}
.ncc-detail-label-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.ncc-detail-label {
  font-size: 20rpx;
  color: $color-text-secondary;
  font-weight: 500;
}
.ncc-detail-ai {
  font-size: 14rpx;
  font-weight: 700;
  color: #fff;
  background-color: $color-forest;
  padding: 1rpx 8rpx;
  border-radius: 6rpx;
  line-height: 1.4;
}
.ncc-detail-value {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  display: flex;
  align-items: center;
  gap: 6rpx;
  &.ncc-placeholder { color: $color-text-secondary; font-weight: 400; font-size: 24rpx; }
}
.ncc-detail-warn {
  display: inline-block;
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background-color: #D4956A;
  margin-left: 6rpx;
  vertical-align: middle;
  flex-shrink: 0;
}
.ncc-detail-editable {
  display: flex;
  align-items: baseline;
}
.ncc-detail-input {
  flex: 1;
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  border: none;
  background: transparent;
  font-variant-numeric: tabular-nums;
}
.ncc-detail-unit {
  font-size: 22rpx;
  color: $color-text-secondary;
  font-weight: 500;
  flex-shrink: 0;
}

/* ── 封面图 ── */
.ncc-cover-section {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 28rpx;
  &:active { opacity: 0.75; }
}
.ncc-cover-thumb {
  width: 72rpx;
  height: 72rpx;
  border-radius: 14rpx;
  flex-shrink: 0;
}
.ncc-cover-add {
  width: 72rpx;
  height: 72rpx;
  border-radius: 14rpx;
  border: 2rpx dashed rgba(0, 0, 0, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background-color: rgba(0, 0, 0, 0.015);
}
.ncc-cover-plus {
  font-size: 36rpx;
  color: $color-text-secondary;
  font-weight: 300;
  line-height: 1;
}
.ncc-cover-label {
  font-size: 24rpx;
  color: $color-text-secondary;
  font-weight: 500;
}
</style>
