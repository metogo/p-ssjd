<template>
  <view class="dashboard-page">

    <!-- ========== 游客模式 ========== -->
    <view v-if="!authStore.isLoggedIn" class="guest-container">
      <view class="guest-hero">
        <view class="guest-logo">
          <view class="gl-cube">
            <view class="gl-top"></view>
            <view class="gl-front"></view>
            <view class="gl-right"></view>
          </view>
          <view class="gl-tally">
            <view class="gl-bar"></view>
            <view class="gl-bar"></view>
            <view class="gl-bar"></view>
            <view class="gl-bar gl-cross"></view>
          </view>
        </view>
        <text class="guest-title">数数家当</text>
        <text class="guest-sub">数数你的家当，感知每天的花费</text>
      </view>

      <view class="feature-list">
        <!-- 资产记录：方盒 -->
        <view class="feature-item">
          <view class="fi-icon">
            <view class="fi-box">
              <view class="box-lid"></view>
              <view class="box-body"></view>
            </view>
          </view>
          <view class="feature-text">
            <text class="feature-name">资产记录</text>
            <text class="feature-desc">轻松录入每件物品，支持AI识别</text>
          </view>
        </view>
        <!-- 日均成本：硬币 -->
        <view class="feature-item">
          <view class="fi-icon">
            <view class="fi-coin">
              <view class="coin-ring"></view>
              <view class="coin-sign">¥</view>
            </view>
          </view>
          <view class="feature-text">
            <text class="feature-name">日均成本</text>
            <text class="feature-desc">自动计算每件物品每天花了多少钱</text>
          </view>
        </view>
        <!-- 到期追踪：沙漏 -->
        <view class="feature-item">
          <view class="fi-icon">
            <view class="fi-hourglass">
              <view class="hg-cap hg-top"></view>
              <view class="hg-glass">
                <view class="hg-tri hg-tri-top"></view>
                <view class="hg-tri hg-tri-bot"></view>
              </view>
              <view class="hg-cap hg-bot"></view>
            </view>
          </view>
          <view class="feature-text">
            <text class="feature-name">到期追踪</text>
            <text class="feature-desc">记录保质期与到期日，到期前智能提醒</text>
          </view>
        </view>
        <!-- 生命周期：环形进度 -->
        <view class="feature-item">
          <view class="fi-icon">
            <view class="fi-ring">
              <view class="ring-track"></view>
              <view class="ring-fill"></view>
              <view class="ring-dot"></view>
            </view>
          </view>
          <view class="feature-text">
            <text class="feature-name">生命周期</text>
            <text class="feature-desc">可视化展示物品使用进度和剩余价值</text>
          </view>
        </view>
      </view>

      <button class="guest-login-btn" @tap="goLogin">
        <text class="guest-login-text">登录开始使用</text>
      </button>
    </view>

    <!-- ========== 已登录模式 ========== -->
    <template v-else>
      <!-- 试用到期提醒 -->
      <TrialBanner />

      <!-- 问候语 -->
      <view class="greeting-row">
        <view v-if="!searchOpen" class="greeting-left">
          <view class="greeting-name-row">
            <text class="greeting-text">{{ greetingText }}</text>
            <RiIcon v-if="membershipStore.status === 'vip'" name="vip-crown-line" :size="32" color="#C4944A" />
          </view>
        </view>
        <!-- 搜索展开时整行变为搜索框 -->
        <view v-if="searchOpen" class="search-bar-inline">
          <RiIcon name="search-line" :size="28" color="rgba(0,0,0,0.3)" />
          <input
            v-model="searchQuery"
            class="search-bar-input"
            :placeholder="mainTab === 'asset' ? '搜索资产名称、分类…' : '搜索物品名称、类型…'"
            maxlength="30"
            confirm-type="search"
            :focus="searchOpen"
          />
          <view class="search-close-btn" @tap="clearSearch">
            <RiIcon name="close-line" :size="32" color="#8A8A8A" />
          </view>
        </view>
        <!-- 搜索图标（未展开时显示在右上角） -->
        <view v-if="!searchOpen" class="search-icon-btn" @tap="toggleSearch">
          <RiIcon name="search-line" :size="36" color="#8A8A8A" />
        </view>
      </view>

      <!-- 统计卡片区 -->
      <view class="stats-row">

        <!-- ══ 资产 tab 统计 ══ -->
        <template v-if="mainTab === 'asset'">
          <view class="stat-card-main">
            <view class="stat-card-sheen"></view>
            <text class="stat-card-label-dark">资产总值</text>
            <view class="main-card-body">
              <text class="stat-card-value stat-card-value-big">¥{{ totalValueDisplay }}</text>
              <view v-if="assetHealthPct > 0" class="health-ring-wrap">
                <view
                  class="health-ring"
                  :style="{ background: `conic-gradient(rgba(255,255,255,0.85) ${assetHealthPct}%, rgba(255,255,255,0.15) 0%)` }"
                >
                  <view class="health-ring-inner">
                    <text class="health-ring-pct">{{ assetHealthPct }}%</text>
                  </view>
                </view>
                <text class="health-ring-label">剩余价值</text>
              </view>
            </view>
            <view class="main-card-status">
              <view v-for="s in assetStatusBadges" :key="s.label" class="status-badge">
                <view class="status-dot" :style="{ backgroundColor: s.color }"></view>
                <text class="status-badge-text">{{ s.label }} {{ s.count }}</text>
              </view>
            </view>
          </view>
          <view class="stat-card-right">
            <view class="stat-card-sm stat-card-cpd">
              <view class="cpd-header-row">
                <text class="cpd-label">日均成本</text>
                <text class="cpd-top-val">¥{{ todayCPDDisplay }}/天</text>
              </view>
              <view v-if="cpdBarItems.length > 0" class="cpd-bar-wrap">
                <view class="cpd-bar-track">
                  <view
                    v-for="(item, idx) in cpdBarItems"
                    :key="idx"
                    class="cpd-bar-seg"
                    :style="{ width: item.pct + '%', backgroundColor: item.color }"
                  ></view>
                </view>
                <view class="cpd-bar-legend">
                  <view
                    v-for="(item, idx) in cpdBarItems.slice(0, 3)"
                    :key="idx"
                    class="cpd-legend-item"
                  >
                    <view class="cpd-legend-dot" :style="{ backgroundColor: item.color }"></view>
                    <text class="cpd-legend-name">{{ item.shortName }}</text>
                    <text class="cpd-legend-val">¥{{ item.cpd }}</text>
                  </view>
                  <view v-if="cpdBarItems.length > 3" class="cpd-legend-item cpd-legend-more">
                    <text class="cpd-legend-name">+{{ cpdBarItems.length - 3 }}件</text>
                  </view>
                </view>
              </view>
              <text v-else class="stat-card-value stat-card-value-green">¥{{ todayCPDDisplay }}/天</text>
            </view>
            <view class="stat-card-sm stat-card-row-2">
              <view class="stat-mini">
                <text class="stat-card-label">资产</text>
                <text class="stat-card-value">{{ assetStore.priceAssets.length }} <text class="stat-unit">件</text></text>
              </view>
              <view v-if="assetStore.expiringAssets.length > 0" class="stat-mini stat-mini-alert">
                <text class="stat-card-label">即将到期</text>
                <text class="stat-card-value stat-expiry-val">{{ assetStore.expiringAssets.length }} <text class="stat-unit">件</text></text>
              </view>
              <view v-else-if="assetStore.aiRecognizedCount > 0" class="stat-mini stat-mini-ai">
                <text class="stat-card-label">✨AI识别</text>
                <text class="stat-card-value stat-ai-val">{{ assetStore.aiRecognizedCount }} <text class="stat-unit">件</text></text>
              </view>
              <view v-else class="stat-mini">
                <text class="stat-card-label">到期追踪</text>
                <text class="stat-card-value">{{ assetStore.expiryAssets.length }} <text class="stat-unit">件</text></text>
              </view>
            </view>
          </view>
        </template>

        <!-- ══ 到期 tab 统计 ══ -->
        <template v-else>
          <!-- 左侧大卡：最紧迫到期项 -->
          <view class="stat-card-main stat-card-expiry-main">
            <view class="stat-card-sheen"></view>
            <text class="stat-card-label-dark">最近到期</text>
            <view class="main-card-body">
              <view class="expiry-urgent-info">
                <text v-if="urgentExpiry" class="expiry-urgent-name">{{ urgentExpiry.name }}</text>
                <text v-else class="expiry-urgent-name expiry-urgent-empty">暂无追踪项</text>
                <view v-if="urgentExpiry" class="expiry-urgent-days-row">
                  <text
                    class="expiry-urgent-days"
                    :class="urgentExpiry.daysRemaining < 0 ? 'days-expired' : urgentExpiry.daysRemaining === 0 ? 'days-critical' : urgentExpiry.daysRemaining <= 7 ? 'days-critical' : urgentExpiry.daysRemaining <= 30 ? 'days-warn' : 'days-ok'"
                  >
                    {{ urgentExpiry.daysRemaining < 0 ? '已过期 ' + Math.abs(urgentExpiry.daysRemaining) + '天' : urgentExpiry.daysRemaining === 0 ? '今天到期' : urgentExpiry.daysRemaining + ' 天后到期' }}
                  </text>
                </view>
                <text v-if="urgentExpiry && allExpiryWithDays.length > 1" class="expiry-next-hint">
                  还有 {{ allExpiryWithDays.length - 1 }} 项待到期
                </text>
              </view>
            </view>
            <view class="main-card-status">
              <view class="status-badge">
                <view class="status-dot" style="background-color: rgba(160,220,170,0.9)"></view>
                <text class="status-badge-text">追踪中 {{ expiryTrackingCount }}</text>
              </view>
              <view v-if="expiredCount > 0" class="status-badge">
                <view class="status-dot" style="background-color: rgba(255,140,120,0.9)"></view>
                <text class="status-badge-text">已过期 {{ expiredCount }}</text>
              </view>
            </view>
          </view>
          <!-- 右侧：到期分布列表 -->
          <view class="stat-card-right">
            <view class="stat-card-sm stat-card-expiry-dist" :class="expiryCriticalCount > 0 || expiredCount > 0 ? 'stat-card-alert' : ''">
              <view class="expiry-dist-header">
                <text class="stat-card-label">到期分布</text>
                <text v-if="expiredCount > 0" class="expiry-dist-overdue">{{ expiredCount }}件已过期</text>
                <text v-else-if="expiryCriticalCount === 0" class="expiry-dist-safe">暂时安全</text>
              </view>
              <!-- 三行列表 -->
              <view class="expiry-row-list">
                <view class="expiry-row-item">
                  <view class="expiry-row-dot" style="background:#E07035"></view>
                  <text class="expiry-row-label">7天内</text>
                  <view class="expiry-row-bar-wrap">
                    <view class="expiry-row-bar" style="background:#E07035" :style="{ width: expiryBarPct(expiryCriticalCount) + '%' }"></view>
                  </view>
                  <text class="expiry-row-count" :class="expiryCriticalCount > 0 ? 'count-alert' : 'count-zero'">{{ expiryCriticalCount }}</text>
                </view>
                <view class="expiry-row-item">
                  <view class="expiry-row-dot" style="background:#D4A843"></view>
                  <text class="expiry-row-label">30天内</text>
                  <view class="expiry-row-bar-wrap">
                    <view class="expiry-row-bar" style="background:#D4A843" :style="{ width: expiryBarPct(expiryIn30Count) + '%' }"></view>
                  </view>
                  <text class="expiry-row-count" :class="expiryIn30Count > 0 ? 'count-warn' : 'count-zero'">{{ expiryIn30Count }}</text>
                </view>
                <view class="expiry-row-item">
                  <view class="expiry-row-dot" style="background:#5A8F5C"></view>
                  <text class="expiry-row-label">90天内</text>
                  <view class="expiry-row-bar-wrap">
                    <view class="expiry-row-bar" style="background:#5A8F5C" :style="{ width: expiryBarPct(expiryIn90Count) + '%' }"></view>
                  </view>
                  <text class="expiry-row-count" :class="expiryIn90Count > 0 ? 'count-safe' : 'count-zero'">{{ expiryIn90Count }}</text>
                </view>
              </view>
              <view class="expiry-dist-total">
                <text class="expiry-dist-total-text">共追踪 {{ expiryTrackingCount }} 件</text>
              </view>
            </view>
          </view>
        </template>

      </view>

      <!-- 网络错误横幅 -->
      <view v-if="assetStore.error" class="error-banner">
        <text class="error-text">{{ assetStore.error }}</text>
        <text class="error-retry" @tap="loadAssets">重试</text>
      </view>

      <!-- 资产/到期 Tab 切换 -->
      <view class="main-tabs">
        <view class="main-tab" :class="{ active: mainTab === 'asset' }" @tap="switchMainTab('asset')">
          <view class="tab-dot dot-asset"></view>
          <text class="main-tab-text">资产</text>
        </view>
        <view class="main-tab" :class="{ active: mainTab === 'expiry' }" @tap="switchMainTab('expiry')">
          <view class="tab-dot dot-expiry"></view>
          <text class="main-tab-text">到期</text>
          <view v-if="assetStore.expiringAssets.length > 0" class="tab-badge">{{ assetStore.expiringAssets.length }}</view>
        </view>
        <view class="tab-right-action">
          <view class="sort-toggle" @tap="toggleSort">
            <RiIcon name="arrow-up-down-line" :size="28" color="#3A5A40" />
            <text class="sort-label">{{ currentSortLabel }}</text>
          </view>
          <view v-if="mainTab === 'asset'" class="view-toggle" @tap="toggleViewMode">
            <RiIcon v-if="viewMode === 'list'" name="list-unordered" :size="32" color="#3A5A40" />
            <RiIcon v-else name="layout-grid-line" :size="32" color="#3A5A40" />
          </view>
          <view class="more-action" @tap="showTabActions">
            <RiIcon name="more-2-fill" :size="32" color="#8A8A8A" />
          </view>
        </view>
      </view>

      <!-- ═══ Tab 内容区（支持左右滑动切换）═══ -->
      <swiper
        class="tab-swiper"
        :current="tabSwiperCurrent"
        :duration="280"
        :disable-touch="swiperTouchDisabled"
        @change="onTabSwiperChange"
      >
        <swiper-item class="tab-swiper-item">

        <!-- ═══ 资产 Tab 内容 ═══ -->
        <scroll-view
          class="asset-list"
          scroll-y
        :refresher-enabled="true"
        :refresher-triggered="refreshing"
        :refresher-threshold="80"
        refresher-default-style="none"
        @refresherrefresh="handleRefresh"
        @refresherpulling="pickRefreshPhrase"
      >
        <view slot="refresher" class="custom-refresher" :class="{ 'refresher-active': refreshing }">
          <view class="refresher-dot" :class="{ 'dot-spinning': refreshing }"></view>
          <text class="refresher-text">{{ refreshPhrase || '下拉刷新' }}</text>
        </view>
        <view v-if="assetStore.loading || (prevLoggedIn && !authStore.isLoggedIn && !assetStore.assets.length)" class="skeleton-grid">
          <view v-for="i in 4" :key="i" class="skeleton-card" />
        </view>

        <view v-else-if="assetStore.priceAssets.length === 0" class="empty-state">
          <view class="empty-fan">
            <view class="fan-card fan-back2"></view>
            <view class="fan-card fan-back1"></view>
            <view class="fan-card fan-front">
              <view class="fan-thumb"></view>
              <view class="fan-lines">
                <view class="fan-line"></view>
                <view class="fan-line fan-line-short"></view>
              </view>
              <view class="fan-bar"></view>
            </view>
          </view>

          <text class="empty-headline">把家当数起来</text>
          <text class="empty-desc">AI 拍照识别物品，自动算出每天花了多少</text>
          <text class="empty-hint">点击下方 + 开始录入</text>
        </view>

        <view v-else-if="viewMode === 'card'" class="asset-grid">
          <view class="grid-col">
            <AssetCard
              v-for="asset in filteredOddAssets"
              :key="asset.id"
              :asset="asset"
              :info="assetStore.getCPDInfo(asset)"
              :expiry-info="assetStore.getExpiryInfo(asset)"
              @tap="goDetail(asset.id)"
            />
          </view>
          <view class="grid-col">
            <AssetCard
              v-for="asset in filteredEvenAssets"
              :key="asset.id"
              :asset="asset"
              :info="assetStore.getCPDInfo(asset)"
              :expiry-info="assetStore.getExpiryInfo(asset)"
              @tap="goDetail(asset.id)"
            />
          </view>
        </view>

        <view v-else class="asset-list-view">
          <!-- 搜索空态 -->
          <view v-if="searchQuery && filteredPriceAssets.length === 0" class="search-empty">
            <RiIcon name="search-line" :size="80" color="#DAD7CD" />
            <text class="se-title">没有找到"{{ searchQuery }}"</text>
            <text class="se-sub">试试其他关键字</text>
          </view>
          <view
            v-for="asset in filteredPriceAssets"
            :key="asset.id"
            class="swipe-wrapper"
          >
            <view
              class="swipe-track asset-swipe-track"
              :class="{ 'swipe-animated': swipeAnimating[asset.id] }"
              :style="{ transform: 'translateX(' + (swipeOffsets[asset.id] || 0) + 'px)' }"
              @touchstart="(e) => onSwipeStart(e, asset.id)"
              @touchmove="(e) => onSwipeMove(e, asset.id)"
              @touchend="() => onSwipeEnd(asset.id)"
              @touchcancel="() => onSwipeCancel(asset.id)"
              @transitionend="() => onSwipeTransitionEnd(asset.id)"
              @tap="() => onSwipeTap(asset.id)"
            >
              <view class="list-item">
              <view class="list-item-thumb">
                <image v-if="asset.image_url" :src="asset.image_url" class="list-thumb-img" mode="aspectFill" />
                <view v-else-if="assetEmojiMap[asset.id]" class="list-thumb-ph" :style="{ backgroundColor: (assetEmojiMap[asset.id] || {}).bg }">
                  <text class="list-thumb-emoji">{{ (assetEmojiMap[asset.id] || {}).emoji }}</text>
                </view>
                <view v-else class="list-thumb-ph" :style="{ backgroundColor: assetNamePlaceholderMap[asset.id]?.bg }">
                  <text class="list-thumb-char" :style="{ color: assetNamePlaceholderMap[asset.id]?.text }">{{ assetNamePlaceholderMap[asset.id]?.char }}</text>
                </view>
              </view>
                <view class="list-item-body">
                  <view class="list-item-name-row">
                    <text
                      v-for="(seg, si) in highlightText(asset.name, searchQuery)"
                      :key="si"
                      class="list-item-name"
                      :class="{ 'hl-match': seg.match }"
                    >{{ seg.text }}</text>
                  </view>
                  <view class="list-item-meta">
                    <view class="list-status-dot" :style="{ backgroundColor: getStatusColor(asset.status) }"></view>
                    <text class="list-item-sub">{{ getStatusLabel(asset.status) }} · {{ assetCPDInfoMap[asset.id]?.heldDays }}天</text>
                  </view>
                </view>
                <view class="list-item-right">
                  <text class="list-item-cpd">¥{{ assetCPDInfoMap[asset.id]?.cpd.toFixed(1) }}/天</text>
                  <text class="list-item-price">¥{{ asset.purchase_price }}</text>
                </view>
              </view>
              <view class="swipe-delete-btn" @tap.stop="confirmDeleteAsset(asset.id, asset.name)">
                <text class="swipe-delete-text">删除</text>
              </view>
            </view>
          </view>
        </view>

        <view class="list-bottom-pad" />
      </scroll-view>

        </swiper-item>
        <swiper-item class="tab-swiper-item">

        <!-- ═══ 到期 Tab 内容 ═══ -->
        <scroll-view
          class="asset-list"
          scroll-y
        :refresher-enabled="true"
        :refresher-triggered="refreshing"
        :refresher-threshold="80"
        refresher-default-style="none"
        @refresherrefresh="handleRefresh"
        @refresherpulling="pickRefreshPhrase"
      >
        <view slot="refresher" class="custom-refresher" :class="{ 'refresher-active': refreshing }">
          <view class="refresher-dot" :class="{ 'dot-spinning': refreshing }"></view>
          <text class="refresher-text">{{ refreshPhrase || '下拉刷新' }}</text>
        </view>
        <view v-if="allExpiryItems.length === 0" class="empty-state">
          <view class="empty-fan">
            <view class="fan-card fan-back2 fan-expiry-back2"></view>
            <view class="fan-card fan-back1 fan-expiry-back1"></view>
            <view class="fan-card fan-front fan-expiry-front">
              <view class="fan-expiry-badge">
                <text class="fan-expiry-num">30</text>
                <text class="fan-expiry-unit">天</text>
              </view>
              <view class="fan-lines">
                <view class="fan-line"></view>
                <view class="fan-line fan-line-short"></view>
              </view>
              <view class="fan-bar fan-bar-warn"></view>
            </view>
          </view>

          <text class="empty-headline">追踪每件物品的到期日</text>
          <text class="empty-desc">AI 扫描保质期，提前提醒避免浪费</text>
          <text class="empty-hint">点击下方 + 添加到期提醒</text>
        </view>

        <view v-else class="expiry-list-view">
          <!-- 搜索空态 -->
          <view v-if="searchQuery && filteredExpiryItems.length === 0" class="search-empty">
            <RiIcon name="search-line" :size="80" color="#DAD7CD" />
            <text class="se-title">没有找到"{{ searchQuery }}"</text>
            <text class="se-sub">试试其他关键字</text>
          </view>
          <view
            v-for="item in filteredExpiryItems"
            :key="item.asset.id"
            class="swipe-wrapper"
          >
            <view
              class="swipe-track"
              :class="{ 'swipe-animated': swipeAnimating[item.asset.id] }"
              :style="{ transform: 'translateX(' + (swipeOffsets[item.asset.id] || 0) + 'px)' }"
              @touchstart="(e) => onSwipeStart(e, item.asset.id)"
              @touchmove="(e) => onSwipeMove(e, item.asset.id)"
              @touchend="() => onSwipeEnd(item.asset.id)"
              @touchcancel="() => onSwipeCancel(item.asset.id)"
              @transitionend="() => onSwipeTransitionEnd(item.asset.id)"
              @tap="() => onSwipeTap(item.asset.id)"
            >
              <view class="expiry-card" :class="'urgency-' + item.urgency">
                <view class="ec-left">
                  <view class="ec-info">
                    <view class="ec-name-row">
                      <text
                        v-for="(seg, si) in highlightText(item.asset.name, searchQuery)"
                        :key="si"
                        class="ec-name"
                        :class="{ 'hl-match': seg.match }"
                      >{{ seg.text }}</text>
                    </view>
                    <text class="ec-type">{{ getExpiryTypeLabel(item.asset.expiry_type) }}</text>
                  </view>
                </view>
                <view class="ec-right">
                  <template v-if="item.daysRemaining > 0">
                    <text class="ec-days-num">{{ item.daysRemaining }}</text>
                    <text class="ec-days-unit">天后到期</text>
                  </template>
                  <template v-else-if="item.daysRemaining === 0">
                    <text class="ec-days-unit ec-days-overdue-label">今天到期</text>
                  </template>
                  <template v-else>
                    <text class="ec-days-unit ec-days-overdue-label">已过期</text>
                    <text class="ec-days-num">{{ Math.abs(item.daysRemaining) }} 天</text>
                  </template>
                </view>
              </view>
              <view class="swipe-delete-btn" @tap.stop="confirmDeleteExpiry(item.asset.id, item.asset.name)">
                <text class="swipe-delete-text">删除</text>
              </view>
            </view>
          </view>
          <view class="expiry-add-entry" @tap="goAddExpiry">
            <text class="expiry-add-plus">+</text>
            <text class="expiry-add-text">添加到期提醒</text>
          </view>
        </view>

        <view class="list-bottom-pad" />
      </scroll-view>

        </swiper-item>
      </swiper>
    </template>

    <!-- 付费墙 -->
    <PaywallModal
      v-if="showPaywall"
      :scene="paywallScene"
      @close="showPaywall = false"

    />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { onShow, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { useAuthStore } from '../../stores/useAuthStore'
import { useAssetStore } from '../../stores/useAssetStore'
import { useMembershipStore } from '../../stores/useMembershipStore'
import AssetCard from '../../components/ui/AssetCard.vue'
import TrialBanner from '../../components/ui/TrialBanner.vue'
import { getNamePlaceholder, getNameEmoji } from '../../utils/categories'
import { parseDateToLocalMs } from '../../utils/cpd'
import PaywallModal from '../../components/ui/PaywallModal.vue'
import RiIcon from '../../components/ui/RiIcon.vue'
import type { PaywallScene } from '../../stores/useMembershipStore'
import type { AssetExpiryInfo } from '../../types/app'

const authStore = useAuthStore()
const assetStore = useAssetStore()
const membershipStore = useMembershipStore()
const refreshing = ref(false)
const refreshPhrase = ref('')

const REFRESH_PHRASES = [
  '今天也要好好生活 ☀️',
  '认真对待每一件物品 ✨',
  '你拥有的，都值得被珍惜',
  '整理生活，整理心情',
  '知道自己拥有什么，才知道真正需要什么',
  '每一笔花费都有它的意义',
  '物尽其用，就是最好的节约',
  '好好吃饭，好好生活 🍚',
  '生活不在别处，就在手边',
  '断舍离的第一步，是看见',
  '你比你以为的，拥有更多',
  '少即是多，质胜于量',
  '用心生活的人，运气不会差',
  '每件物品都是生活的注脚',
  '今天的你，也在认真过日子',
  '把日子过成诗 📖',
  '好的物品值得被记录',
  '理清家当，心里踏实',
  '生活的质感藏在细节里',
  '珍惜已有的，期待将来的',
  '做生活的主人，不做物品的奴隶',
  '你的每一天都值 ¥0.0',
  '简单生活，自在如风 🌿',
  '认真记录，是对生活的温柔',
  '把小日子过得有声有色',
  '世间好物不坚牢，彩云易散琉璃脆',
  '拥有的刚刚好 ☺️',
  '生活的美好，从不昂贵',
  '每一件物品，都有自己的故事',
  '今天又是元气满满的一天',
  '慢慢来，比较快 🐌',
  '精打细算也是一种浪漫',
  '家是最好的地方 🏠',
  '惜物者，物恒在',
  '数一数，其实你很富有',
  '好好生活，慢慢变富',
  '让每一分钱都花得明白',
  '拥有少一点，快乐多一点',
  '你正在变成更好的生活家',
  '柴米油盐，也是人间烟火',
]

let _phrasePicked = false
function pickRefreshPhrase() {
  if (_phrasePicked) return
  _phrasePicked = true
  const idx = Math.floor(Math.random() * REFRESH_PHRASES.length)
  refreshPhrase.value = REFRESH_PHRASES[idx]
}
const showPaywall = ref(false)
const paywallScene = ref<PaywallScene>('asset_limit')

const mainTab = ref<'asset' | 'expiry'>('asset')
const viewMode = ref<'card' | 'list'>('card')
const assetSort = ref<'time' | 'alpha'>('time')
const expirySort = ref<'time' | 'alpha'>('time')

// 用户曾经登录过（storage 有标志），但本次 checkSession 还未完成时，用来显示骨架屏
const prevLoggedIn = uni.getStorageSync('wuji_logged_in') === '1'

// ── 搜索状态 ──
const searchOpen = ref(false)
const searchQuery = ref('')

function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (!searchOpen.value) {
    searchQuery.value = ''
  }
}

function clearSearch() {
  searchQuery.value = ''
  searchOpen.value = false
}

// 切换 tab 时清空搜索
function switchMainTab(tab: 'asset' | 'expiry') {
  mainTab.value = tab
  searchQuery.value = ''
}

// swiper 联动：计算 current index 及响应滑动切换
const tabSwiperCurrent = computed(() => mainTab.value === 'asset' ? 0 : 1)
// 行内左滑（删除手势）期间禁用 swiper touch，避免两种横向手势冲突
const swiperTouchDisabled = ref(false)
function onTabSwiperChange(e: any) {
  const idx = e.detail.current as number
  mainTab.value = idx === 0 ? 'asset' : 'expiry'
  searchQuery.value = ''
}

function toggleViewMode() {
  viewMode.value = viewMode.value === 'card' ? 'list' : 'card'
  try {
    uni.setStorageSync('asset_view_mode', viewMode.value)
  } catch { /* ignore */ }
}

function toggleSort() {
  if (mainTab.value === 'asset') {
    assetSort.value = assetSort.value === 'time' ? 'alpha' : 'time'
    try { uni.setStorageSync('asset_sort_mode', assetSort.value) } catch { /* ignore */ }
  } else {
    expirySort.value = expirySort.value === 'time' ? 'alpha' : 'time'
    try { uni.setStorageSync('expiry_sort_mode', expirySort.value) } catch { /* ignore */ }
  }
}

const currentSortLabel = computed(() => {
  const mode = mainTab.value === 'asset' ? assetSort.value : expirySort.value
  return mode === 'time' ? '时间' : '字母'
})

try {
  const saved = uni.getStorageSync('asset_view_mode')
  if (saved === 'list') viewMode.value = 'list'
  const savedAssetSort = uni.getStorageSync('asset_sort_mode')
  if (savedAssetSort === 'alpha') assetSort.value = 'alpha'
  const savedExpirySort = uni.getStorageSync('expiry_sort_mode')
  if (savedExpirySort === 'alpha') expirySort.value = 'alpha'
} catch { /* ignore */ }

const statusMap: Record<string, { label: string; color: string }> = {
  active:   { label: '在用', color: '#3A5A40' },
  idle:     { label: '闲置', color: '#7B6B52' },
  sold:     { label: '已售', color: '#8A8A8A' },
  scrapped: { label: '报废', color: '#999999' },
}
function getStatusColor(status: string) { return statusMap[status]?.color ?? '#3A5A40' }
function getStatusLabel(status: string) { return statusMap[status]?.label ?? '在用' }

function getExpiryTypeLabel(t: string | null | undefined): string {
  return t || '未标记'
}

const sortedPriceAssets = computed(() => {
  const list = [...assetStore.priceAssets]
  if (assetSort.value === 'alpha') {
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'zh-Hans'))
  }
  return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
})

const allExpiryItems = computed(() => {
  const items = assetStore.assets
    .filter(a => !!a.expiry_date && a.status !== 'sold' && a.status !== 'scrapped' && !a.deleted_at)
    .map(a => {
      const info = assetStore.getExpiryInfo(a)!
      return { asset: a, daysRemaining: info.daysRemaining, urgency: info.urgency }
    })
  if (expirySort.value === 'alpha') {
    return items.sort((a, b) => (a.asset.name || '').localeCompare(b.asset.name || '', 'zh-Hans'))
  }
  // 默认按到期日升序（最快到期的在前）
  return items.sort((a, b) => a.daysRemaining - b.daysRemaining)
})

// ── 搜索过滤 ──
const filteredPriceAssets = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return sortedPriceAssets.value
  return sortedPriceAssets.value.filter(a =>
    a.name.toLowerCase().includes(q) ||
    (a.category ?? '').toLowerCase().includes(q)
  )
})

const filteredExpiryItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return allExpiryItems.value
  return allExpiryItems.value.filter(item =>
    item.asset.name.toLowerCase().includes(q) ||
    (item.asset.expiry_type ?? '').toLowerCase().includes(q)
  )
})

const filteredOddAssets  = computed(() => filteredPriceAssets.value.filter((_, i) => i % 2 === 0))
const filteredEvenAssets = computed(() => filteredPriceAssets.value.filter((_, i) => i % 2 === 1))

// 预计算 list 模式下每个资产的首字占位符，避免在 v-for 中重复执行
const assetNamePlaceholderMap = computed(() => {
  const map: Record<string, ReturnType<typeof getNamePlaceholder>> = {}
  for (const a of assetStore.assets) {
    map[a.id] = getNamePlaceholder(a.name ?? '')
  }
  return map
})

const assetEmojiMap = computed(() => {
  const map: Record<string, ReturnType<typeof getNameEmoji>> = {}
  for (const a of assetStore.assets) {
    map[a.id] = getNameEmoji(a.name ?? '')
  }
  return map
})

// 预计算 list 模式下每个资产的 CPD 信息，避免在 v-for 中重复执行
const assetCPDInfoMap = computed(() => {
  const map: Record<string, ReturnType<typeof assetStore.getCPDInfo>> = {}
  for (const a of assetStore.priceAssets) {
    map[a.id] = assetStore.getCPDInfo(a)
  }
  return map
})

// ── 关键字高亮分段 ──
function highlightText(text: string, query: string): Array<{ text: string; match: boolean }> {
  if (!query.trim()) return [{ text, match: false }]
  const q = query.trim().toLowerCase()
  const result: Array<{ text: string; match: boolean }> = []
  let lower = text.toLowerCase()
  let cursor = 0
  let idx = lower.indexOf(q, cursor)
  while (idx !== -1) {
    if (idx > cursor) result.push({ text: text.slice(cursor, idx), match: false })
    result.push({ text: text.slice(idx, idx + q.length), match: true })
    cursor = idx + q.length
    idx = lower.indexOf(q, cursor)
  }
  if (cursor < text.length) result.push({ text: text.slice(cursor), match: false })
  return result
}
const todayCPDDisplay = computed(() => assetStore.todayCPD.toFixed(1))

// 资产健康度：剩余价值 / 原始总值
const assetHealthPct = computed(() => {
  // 只统计"三项数据齐全"的资产：购入价 + 使用年限 + 购入日期
  const complete = assetStore.priceAssets.filter(
    a => a.status !== 'sold' && a.status !== 'scrapped'
      && a.purchase_price && a.preset_lifespan_days && a.purchase_date
  )
  if (complete.length < 1) return 0
  const totalOriginal = complete.reduce((s, a) => s + a.purchase_price!, 0)
  if (!totalOriginal) return 0
  // 仅对这批资产计算当前剩余价值
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const residual = complete.reduce((s, a) => {
    const startMs = parseDateToLocalMs(a.purchase_date!)
    const heldDays = Math.max(0, Math.floor((now.getTime() - startMs) / 86400000))
    const cpd = a.purchase_price! / a.preset_lifespan_days!
    return s + Math.max(0, a.purchase_price! - cpd * heldDays)
  }, 0)
  return Math.round(Math.min(99, Math.max(1, (residual / totalOriginal) * 100)))
})

// 资产状态徽章
const STATUS_CFG: Record<string, { label: string; color: string }> = {
  active:   { label: '在用', color: 'rgba(160,220,170,0.9)' },
  idle:     { label: '闲置', color: 'rgba(220,185,120,0.9)' },
  sold:     { label: '已售', color: 'rgba(180,180,180,0.7)' },
  scrapped: { label: '报废', color: 'rgba(150,150,150,0.6)' },
}
const assetStatusBadges = computed(() => {
  const counts: Record<string, number> = {}
  for (const a of assetStore.priceAssets) {
    const s = a.status ?? 'active'
    counts[s] = (counts[s] ?? 0) + 1
  }
  return Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => ({ label: STATUS_CFG[s]?.label ?? s, color: STATUS_CFG[s]?.color ?? '#fff', count: n }))
})

// ── 到期 tab 统计数据 ──
// allExpiryWithDays: 全量追踪项 + 各自剩余天数，不受 90 天限制
const allExpiryWithDays = computed(() => {
  const now = new Date().setHours(0, 0, 0, 0)
  return assetStore.expiryAssets
    .filter(a => a.expiry_date)
    .map(a => ({
      asset: a,
      daysRemaining: Math.ceil((parseDateToLocalMs(a.expiry_date!) - now) / 86400000),
    }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
})

// 最紧迫一项（剩余天数最少，含过期）
const urgentExpiry = computed(() => {
  if (!allExpiryWithDays.value.length) return null
  const first = allExpiryWithDays.value[0]
  return {
    name: (first.asset.name || '未命名').slice(0, 12),
    daysRemaining: first.daysRemaining,
  }
})
const expiryTrackingCount = computed(() => assetStore.expiryAssets.length)
const expiredCount = computed(() =>
  allExpiryWithDays.value.filter(e => e.daysRemaining <= 0).length
)
const expiryCriticalCount = computed(() =>
  allExpiryWithDays.value.filter(e => e.daysRemaining > 0 && e.daysRemaining <= 7).length
)
const expiryIn30Count = computed(() =>
  allExpiryWithDays.value.filter(e => e.daysRemaining > 0 && e.daysRemaining <= 30).length
)
const expiryIn90Count = computed(() =>
  allExpiryWithDays.value.filter(e => e.daysRemaining > 0 && e.daysRemaining <= 90).length
)

// 到期分布进度条宽度（以追踪总数为基准，最小8%保证可见）
function expiryBarPct(count: number): number {
  if (!expiryTrackingCount.value) return 0
  return Math.max(count > 0 ? 8 : 0, Math.round((count / expiryTrackingCount.value) * 100))
}

// 资产日均成本构成色条数据
const CPD_PALETTE = [
  '#3A5A40', '#5C8A5E', '#7FB285', '#A3C4A8',
  '#8B6E4E', '#B08D6A', '#C4A882', '#E0C9A6',
  '#4A6572', '#6B8FA0', '#3D7A6B', '#6BAA97',
]
const cpdBarItems = computed(() => {
  const assets = assetStore.priceAssets.filter(
    a => a.purchase_price && a.preset_lifespan_days && a.status === 'active'
  )
  if (!assets.length) return []
  const sorted = assets
    .map(a => {
      const cpd = a.purchase_price! / a.preset_lifespan_days!
      return {
        name: a.name || '未命名',
        shortName: (a.name || '').replace(/[【】\[\]()（）「」『』\s]/g, '').slice(0, 4) || '物品',
        cpd: cpd.toFixed(1),
        raw: cpd,
      }
    })
    .sort((a, b) => b.raw - a.raw)
  const total = sorted.reduce((s, i) => s + i.raw, 0) || 1
  return sorted.map((i, idx) => ({
    ...i,
    color: CPD_PALETTE[idx % CPD_PALETTE.length],
    pct: Math.max(2, (i.raw / total) * 100),
  }))
})

const greetingText = computed(() => {
  const name = authStore.displayName
  return `欢迎回来, ${name}`
})

const totalValueDisplay = computed(() => {
  const v = Math.round(assetStore.totalResidualValue)
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
})

let _loadingPromise: Promise<void> | null = null

async function loadAssets() {
  if (!authStore.isLoggedIn) return
  if (!authStore.sessionChecked) return
  if (_loadingPromise) return
  _loadingPromise = assetStore.fetchAssets()
  await _loadingPromise
  _loadingPromise = null
}

async function handleRefresh() {
  pickRefreshPhrase()
  refreshing.value = true
  await assetStore.fetchAssets()
  refreshing.value = false
  _phrasePicked = false
  // 清理已不存在的 swipe 状态
  const validIds = new Set(assetStore.assets.map(a => a.id))
  for (const k of Object.keys(swipeOffsets)) {
    if (!validIds.has(k)) {
      delete swipeOffsets[k]
      delete swipeAnimating[k]
    }
  }
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/asset-detail/index?id=${encodeURIComponent(id)}` })
}

function goAiScan() {
  if (!membershipStore.canAddAsset(assetStore.priceAssets.length)) {
    paywallScene.value = 'asset_limit'
    showPaywall.value = true
    return
  }
  uni.navigateTo({ url: '/pages/add/index' })
}

function goAdd() {
  if (!membershipStore.canAddAsset(assetStore.priceAssets.length)) {
    paywallScene.value = 'asset_limit'
    showPaywall.value = true
    return
  }
  uni.navigateTo({ url: '/pages/add/index' })
}

function goAddExpiry() {
  if (!membershipStore.canAddExpiry(assetStore.expiryAssets.length)) {
    paywallScene.value = 'expiry_limit'
    showPaywall.value = true
    return
  }
  uni.navigateTo({ url: '/pages/add-expiry/index' })
}

function goManualAdd() {
  if (!membershipStore.canAddAsset(assetStore.priceAssets.length)) {
    paywallScene.value = 'asset_limit'
    showPaywall.value = true
    return
  }
  uni.navigateTo({ url: '/pages/manual-add/index' })
}

function goExpiryOcr() {
  if (!membershipStore.canAddExpiry(assetStore.expiryAssets.length)) {
    paywallScene.value = 'expiry_limit'
    showPaywall.value = true
    return
  }
  uni.navigateTo({ url: '/pages/expiry-ocr/index' })
}


function showTabActions() {
  const label = mainTab.value === 'asset' ? '资产' : '到期追踪'
  const count = mainTab.value === 'asset' ? assetStore.priceAssets.length : allExpiryItems.value.length
  if (count === 0) {
    uni.showToast({ title: '当前没有数据', icon: 'none' })
    return
  }
  uni.showActionSheet({
    itemList: [`清空全部${label}`],
    success(res) {
      if (res.tapIndex === 0) confirmClearAll()
    },
  })
}

function confirmClearAll() {
  const label = mainTab.value === 'asset' ? '资产' : '到期追踪'
  const count = mainTab.value === 'asset' ? assetStore.priceAssets.length : allExpiryItems.value.length
  uni.showModal({
    title: '确认清空',
    content: `确定要清空全部 ${count} 条${label}记录吗？此操作不可恢复。`,
    confirmText: '清空',
    confirmColor: '#C97C6D',
    success(res) {
      if (res.confirm) handleClearAll()
    },
  })
}

// ── 左滑删除 ──
const swipeOffsets = reactive<Record<string, number>>({})
const swipeAnimating = reactive<Record<string, boolean>>({})
const DELETE_BTN_W = 88
const DIRECTION_THRESHOLD = 8

let _touchId = ''
let _startX = 0
let _startY = 0
let _startOffset = 0
let _dirDecided = false
let _isHorizontal = false
let _moved = false

function closeAllSwipes(exceptId?: string) {
  for (const k of Object.keys(swipeOffsets)) {
    if (k !== exceptId && swipeOffsets[k] !== 0) {
      swipeAnimating[k] = true
      swipeOffsets[k] = 0
    }
  }
}

function onSwipeStart(e: any, id: string) {
  swiperTouchDisabled.value = true
  const touch = e.touches[0]
  _touchId = id
  _startX = touch.clientX
  _startY = touch.clientY
  _startOffset = swipeOffsets[id] || 0
  _dirDecided = false
  _isHorizontal = false
  _moved = false
  swipeAnimating[id] = false
  closeAllSwipes(id)
}

function onSwipeMove(e: any, id: string) {
  if (_touchId !== id) return
  const touch = e.touches[0]
  const dx = touch.clientX - _startX
  const dy = touch.clientY - _startY

  if (!_dirDecided) {
    if (Math.abs(dx) < DIRECTION_THRESHOLD && Math.abs(dy) < DIRECTION_THRESHOLD) return
    _dirDecided = true
    _isHorizontal = Math.abs(dx) > Math.abs(dy)
    if (!_isHorizontal) {
      _touchId = ''
      swipeAnimating[id] = true
      swipeOffsets[id] = _startOffset < -DELETE_BTN_W / 3 ? -DELETE_BTN_W : 0
      return
    }
  }

  _moved = true
  let offset = _startOffset + dx
  if (offset < -DELETE_BTN_W) offset = -DELETE_BTN_W - (offset + DELETE_BTN_W) * 0.15
  offset = Math.min(0, offset)
  swipeOffsets[id] = offset
}

function onSwipeEnd(id: string) {
  swiperTouchDisabled.value = false
  if (_touchId !== id) return
  _touchId = ''
  swipeAnimating[id] = true
  if (!_moved) {
    swipeOffsets[id] = _startOffset < -DELETE_BTN_W / 3 ? -DELETE_BTN_W : 0
  } else {
    const cur = swipeOffsets[id] || 0
    swipeOffsets[id] = cur < -DELETE_BTN_W / 3 ? -DELETE_BTN_W : 0
  }
  // tap 事件在 touchend 之后触发，此处延迟重置确保 onSwipeTap 能读到正确值
  nextTick(() => { _moved = false })
}

function onSwipeCancel(id: string) {
  swiperTouchDisabled.value = false
  if (_touchId !== id) return
  _touchId = ''
  swipeAnimating[id] = true
  swipeOffsets[id] = _startOffset < -DELETE_BTN_W / 3 ? -DELETE_BTN_W : 0
  _moved = false
}

function onSwipeTransitionEnd(id: string) {
  swipeAnimating[id] = false
}

function onSwipeTap(id: string) {
  if (_moved) return
  if (swipeOffsets[id] && swipeOffsets[id] !== 0) {
    swipeAnimating[id] = true
    swipeOffsets[id] = 0
  } else {
    goDetail(id)
  }
}

function confirmDeleteExpiry(id: string, name: string) {
  uni.showModal({
    title: '删除确认',
    content: `确定删除「${name}」的到期提醒吗？`,
    confirmText: '删除',
    confirmColor: '#E8534A',
    success(res) {
      if (res.confirm) doDeleteExpiry(id)
    },
  })
}

function confirmDeleteAsset(id: string, name: string) {
  uni.showModal({
    title: '删除确认',
    content: `确定删除资产「${name}」吗？`,
    confirmText: '删除',
    confirmColor: '#E8534A',
    success(res) {
      if (res.confirm) doDeleteAsset(id)
    },
  })
}

async function doDeleteAsset(id: string) {
  try {
    await assetStore.deleteAsset(id)
    delete swipeOffsets[id]
    delete swipeAnimating[id]
    uni.showToast({ title: '已删除', icon: 'success' })
  } catch {
    uni.showToast({ title: '删除失败', icon: 'none' })
  }
}

async function doDeleteExpiry(id: string) {
  try {
    await assetStore.deleteAsset(id)
    delete swipeOffsets[id]
    delete swipeAnimating[id]
    uni.showToast({ title: '已删除', icon: 'success' })
  } catch {
    uni.showToast({ title: '删除失败', icon: 'none' })
  }
}

async function handleClearAll() {
  uni.showLoading({ title: '清空中...', mask: true })
  try {
    if (mainTab.value === 'asset') {
      await assetStore.clearAllAssets()
    } else {
      const ids = allExpiryItems.value.map(e => e.asset.id)
      await assetStore.clearExpiryAssets(ids)
    }
    // 清空 swipe 状态
    for (const k of Object.keys(swipeOffsets)) {
      delete swipeOffsets[k]
      delete swipeAnimating[k]
    }
    uni.hideLoading()
    uni.showToast({ title: '已清空', icon: 'success' })
  } catch {
    uni.hideLoading()
    uni.showToast({ title: '清空失败，请重试', icon: 'none' })
  }
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/index' })
}

watch(() => authStore.isLoggedIn, (loggedIn) => {
  if (loggedIn) {
    loadAssets()
    membershipStore.fetchMembership()
  } else {
    // 登出时清空本地缓存，防止脏数据在下一个账号登录前残留
    assetStore.clearLocalCache()
  }
})

// checkSession 完成后触发首次数据加载（解决冷启动时 SDK token 尚未恢复导致列表空白的问题）
watch(() => authStore.sessionChecked, (checked) => {
  if (checked && authStore.isLoggedIn) {
    loadAssets()
    membershipStore.fetchMembership()
  }
})

onMounted(() => {
  // 预选一条词，让刷新器在初始状态就有内容可显示
  // 不重置 _phrasePicked，这样下拉时 @refresherpulling 会重新选一条新词
  pickRefreshPhrase()
})
onShow(() => {
  loadAssets()
  // #ifdef MP-WEIXIN
  const page = getCurrentPages().pop() as any
  if (page && typeof page.getTabBar === 'function') {
    page.getTabBar()?.setData({ selected: 0 })
  }
  // #endif
})

onShareAppMessage(() => ({
  title: '数数家当 — AI识别物品，自动算出每天花了多少',
  path: '/pages/index/index',
}))

onShareTimeline(() => ({
  title: '数数家当 — 物品管理 · 日均成本 · 到期提醒',
}))
</script>

<style lang="scss" scoped>
.dashboard-page {
  height: 100vh;
  background-color: $color-bg-base;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}

/* ========== 游客模式 ========== */
.guest-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx $spacing-page calc(180rpx + env(safe-area-inset-bottom));
}

.guest-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 64rpx;
}

.guest-logo {
  width: 140rpx;
  height: 140rpx;
  border-radius: 32rpx;
  background-color: $color-forest;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
  position: relative;
  overflow: hidden;
}

.gl-cube {
  position: relative;
  width: 52rpx; height: 52rpx;
  margin-right: 6rpx; margin-top: 8rpx;
}
.gl-top {
  position: absolute;
  top: 0; left: 6rpx;
  width: 36rpx; height: 16rpx;
  background-color: rgba(255, 255, 255, 0.95);
  transform: skewX(-30deg);
  border-radius: 2rpx;
}
.gl-front {
  position: absolute;
  top: 14rpx; left: 0;
  width: 30rpx; height: 32rpx;
  background-color: rgba(255, 255, 255, 0.75);
  border-radius: 0 0 0 3rpx;
}
.gl-right {
  position: absolute;
  top: 14rpx; left: 30rpx;
  width: 18rpx; height: 32rpx;
  background-color: rgba(255, 255, 255, 0.55);
  transform: skewY(-20deg);
  border-radius: 0 3rpx 3rpx 0;
}
.gl-tally {
  display: flex;
  gap: 5rpx;
  position: absolute;
  right: 22rpx; top: 30rpx;
}
.gl-bar {
  width: 4rpx; height: 28rpx;
  background-color: rgba(255, 255, 255, 0.85);
  border-radius: 2rpx;
}
.gl-cross {
  position: absolute;
  width: 36rpx; height: 4rpx;
  top: 12rpx; left: -4rpx;
  transform: rotate(-25deg);
}

.guest-title {
  font-size: 44rpx;
  font-weight: 700;
  color: $color-text-primary;
  margin-bottom: 8rpx;
}

.guest-sub {
  font-size: $font-small;
  color: $color-text-secondary;
}

.feature-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 48rpx;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background-color: $color-bg-card;
  border-radius: $radius-md;
  padding: 24rpx 24rpx;
  box-shadow: $shadow-flat;
}

/* ── Feature Icons ── */
.fi-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 18rpx;
  background-color: rgba(58, 90, 64, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
}

/* 资产记录：方盒 */
.fi-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.box-lid {
  width: 28rpx;
  height: 4rpx;
  background-color: $color-sage;
  border-radius: 2rpx;
  margin-bottom: 2rpx;
}
.box-body {
  width: 22rpx;
  height: 18rpx;
  border: 3rpx solid $color-sage;
  border-top: none;
  border-radius: 0 0 4rpx 4rpx;
}

/* 日均成本：硬币 */
.fi-coin {
  position: relative;
  width: 28rpx;
  height: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.coin-ring {
  position: absolute;
  inset: 0;
  border: 3rpx solid $color-sage;
  border-radius: 50%;
}
.coin-sign {
  font-size: 18rpx;
  font-weight: 700;
  color: $color-forest;
  line-height: 1;
}

/* 到期追踪：沙漏 */
.fi-hourglass {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.hg-cap {
  width: 22rpx;
  height: 4rpx;
  background-color: $color-sage;
  border-radius: 2rpx;
}
.hg-glass {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 18rpx;
  position: relative;
}
.hg-tri {
  width: 0;
  height: 0;
}
.hg-tri-top {
  border-left: 8rpx solid transparent;
  border-right: 8rpx solid transparent;
  border-top: 9rpx solid $color-moss;
}
.hg-tri-bot {
  border-left: 8rpx solid transparent;
  border-right: 8rpx solid transparent;
  border-bottom: 9rpx solid $color-moss;
}

/* 生命周期：环形进度 */
.fi-ring {
  position: relative;
  width: 26rpx;
  height: 26rpx;
}
.ring-track {
  position: absolute;
  inset: 0;
  border: 3rpx solid rgba(58, 90, 64, 0.12);
  border-radius: 50%;
}
.ring-fill {
  position: absolute;
  inset: 0;
  border: 3rpx solid transparent;
  border-top-color: $color-sage;
  border-right-color: $color-sage;
  border-radius: 50%;
  transform: rotate(-45deg);
}
.ring-dot {
  position: absolute;
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background-color: $color-forest;
  top: -1rpx;
  left: 50%;
  transform: translateX(-50%);
}

.feature-text {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.feature-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.feature-desc {
  font-size: 22rpx;
  color: $color-text-secondary;
  line-height: 1.4;
}

.guest-login-btn {
  width: 100%;
  height: 96rpx;
  padding: 0;
  margin: 0;
  margin-top: auto;
  border-radius: $radius-btn;
  background-color: $color-forest;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}

.guest-login-text {
  color: $color-mist;
  font-size: 32rpx;
  font-weight: 600;
}

/* ========== 已登录模式 ========== */

/* ── 问候语 ── */
.greeting-row {
  padding: 32rpx $spacing-page 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.greeting-left {
  flex: 1;
  overflow: hidden;
}

/* ── 顶部搜索图标 ── */
.search-icon-btn {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
  flex-shrink: 0;
  &:active { background: rgba(0,0,0,0.05); }
}

/* ── 内联搜索框（替换问候语行）── */
.search-bar-inline {
  flex: 1;
  display: flex;
  align-items: center;
  background: $color-bg-card;
  border-radius: 40rpx;
  padding: 0 20rpx;
  height: 72rpx;
  gap: 12rpx;
  border: 1.5rpx solid rgba(58,90,64,0.2);
  box-shadow: $shadow-inset;
}

.search-close-btn {
  width: 44rpx;
  height: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &:active { opacity: 0.6; }
}

.greeting-name-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-wrap: wrap;
}

.greeting-text {
  font-size: 44rpx;
  font-weight: 700;
  color: $color-text-primary;
  line-height: 1.3;
}


/* ── 统计卡片区 ── */
.stats-row {
  display: flex;
  gap: 16rpx;
  padding: 0 $spacing-page 24rpx;
  flex-shrink: 0;
}

.stat-card-main {
  flex: 3;
  padding: 28rpx 28rpx 24rpx;
  gap: 8rpx;
  background: linear-gradient(145deg, #3A5A40 0%, #2E4A33 60%, #243D29 100%);
  border-radius: $radius-card;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 8rpx 40rpx rgba(46, 74, 51, 0.35), 0 2rpx 8rpx rgba(0,0,0,0.12);
  overflow: hidden;
  position: relative;
}

.main-card-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4rpx 0 2rpx;
}

.health-ring-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  flex-shrink: 0;
}

.health-ring {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.health-ring-inner {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #2E4A33;
  display: flex;
  align-items: center;
  justify-content: center;
}

.health-ring-pct {
  font-size: 17rpx;
  font-weight: 700;
  color: rgba(255,255,255,0.9);
  letter-spacing: -0.5rpx;
}

.health-ring-label {
  font-size: 18rpx;
  color: rgba(255,255,255,0.5);
  white-space: nowrap;
}

.main-card-status {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx 16rpx;
  margin-top: 4rpx;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-badge-text {
  font-size: 20rpx;
  color: rgba(255,255,255,0.65);
}

.stat-card-sheen {
  position: absolute;
  top: 0;
  left: -120%;
  width: 60%;
  height: 100%;
  background: linear-gradient(
    105deg,
    transparent 0%,
    rgba(255, 255, 255, 0.04) 30%,
    rgba(255, 255, 255, 0.13) 50%,
    rgba(255, 255, 255, 0.04) 70%,
    transparent 100%
  );
  transform: skewX(-15deg);
  animation: sheen-sweep 5s ease-in-out infinite;
  pointer-events: none;
}

@keyframes sheen-sweep {
  0%   { left: -120%; }
  18%  { left: 160%; }
  100% { left: 160%; }
}

.stat-card-right {
  flex: 2;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.stat-card-sm {
  flex: 1;
  padding: 20rpx 24rpx;
  gap: 8rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  display: flex;
  flex-direction: column;
  justify-content: center;
  box-shadow: $shadow-card;
}

.stat-card-cpd {
  padding-bottom: 14rpx;
}

.cpd-header-row {
  display: flex;
  align-items: baseline;
  gap: 6rpx;
  margin-bottom: 10rpx;
  white-space: nowrap;
}

.cpd-label {
  font-size: 20rpx;
  color: $color-text-secondary;
  flex-shrink: 0;
}

.cpd-top-val {
  font-size: 30rpx;
  font-weight: 700;
  color: $color-forest;
  flex-shrink: 0;
}

.cpd-bar-wrap {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.cpd-bar-track {
  display: flex;
  height: 20rpx;
  border-radius: 10rpx;
  overflow: hidden;
  background-color: rgba(0, 0, 0, 0.05);
  gap: 2rpx;
}

.cpd-bar-seg {
  height: 100%;
  border-radius: 4rpx;
  transition: width 0.6s ease;
}

.cpd-bar-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6rpx 14rpx;
  margin-top: 4rpx;
}

.cpd-legend-item {
  display: flex;
  align-items: center;
  gap: 6rpx;
}

.cpd-legend-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.cpd-legend-name {
  font-size: 18rpx;
  color: $color-text-secondary;
  max-width: 56rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cpd-legend-val {
  font-size: 18rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.cpd-legend-more {
  opacity: 0.55;
}

.stat-card-label {
  font-size: 24rpx;
  color: $color-text-secondary;
}

.stat-card-label-dark {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.65);
}

.stat-card-value {
  font-size: 36rpx;
  font-weight: 700;
  color: $color-text-primary;
  line-height: 1.2;
}

.stat-card-value-big {
  font-size: 56rpx;
  font-weight: 800;
  color: #FFFFFF;
  letter-spacing: -1rpx;
}

.stat-card-value-green {
  color: $color-forest;
}

.stat-unit {
  font-size: 24rpx;
  font-weight: 400;
  color: $color-text-secondary;
}

/* ── 错误横幅 ── */
.error-banner {
  background-color: $color-warning-bg;
  padding: $spacing-sm $spacing-page;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.error-text {
  font-size: $font-small;
  color: #8a6500;
}

.error-retry {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 600;
}

/* ── 统计卡片区扩展 ── */
.stat-card-row-2 {
  flex-direction: row !important;
  gap: 0 !important;
  padding: 14rpx 0 !important;
  align-items: stretch;
}
.stat-mini {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  padding: 0 8rpx;
  .stat-card-label { font-size: 20rpx; }
  .stat-card-value { font-size: 30rpx; }
}
.stat-mini-alert,
.stat-mini-ai {
  border-left: 2rpx solid rgba(0,0,0,0.06);
}
.stat-expiry-val {
  color: #D4956A !important;
}
.stat-ai-val {
  color: #7B6B52 !important;
}

/* ── 到期 tab 统计卡片 ── */
.stat-card-expiry-main {
  background: linear-gradient(145deg, #4A3828 0%, #3A2C1E 60%, #2E2118 100%) !important;
}

.expiry-urgent-info {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex: 1;
}

.expiry-urgent-name {
  font-size: 30rpx;
  font-weight: 700;
  color: #FFFFFF;
  line-height: 1.3;
  word-break: break-all;
}

.expiry-urgent-empty {
  font-size: 26rpx;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.45);
}

.expiry-urgent-days-row {
  margin-top: 4rpx;
}

.expiry-urgent-days {
  font-size: 24rpx;
  font-weight: 600;
  border-radius: 20rpx;
  padding: 4rpx 16rpx;
}

.days-ok {
  background: rgba(100, 180, 120, 0.25);
  color: rgba(160, 230, 170, 0.95);
}

.days-warn {
  background: rgba(180, 160, 60, 0.25);
  color: rgba(240, 210, 100, 0.95);
}

.days-critical {
  background: rgba(220, 120, 60, 0.25);
  color: rgba(255, 170, 100, 0.95);
}

.days-expired {
  background: rgba(220, 80, 60, 0.25);
  color: rgba(255, 130, 110, 0.95);
}

.expiry-next-hint {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 6rpx;
}

.stat-card-alert {
  border: 1rpx solid rgba(220, 120, 60, 0.35);
  background-color: rgba(220, 100, 50, 0.06) !important;
}

.expiry-sub-hint {
  font-size: 20rpx;
  color: $color-text-secondary;
  margin-top: 4rpx;
}

/* ── 到期分布列表卡 ── */
.stat-card-expiry-dist {
  flex: 1;
  justify-content: space-between;
}

.expiry-dist-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14rpx;
}

.expiry-dist-overdue {
  font-size: 20rpx;
  font-weight: 600;
  color: #E07060;
}

.expiry-dist-safe {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.expiry-row-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.expiry-row-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.expiry-row-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.expiry-row-label {
  font-size: 20rpx;
  color: $color-text-secondary;
  width: 72rpx;
  flex-shrink: 0;
}

.expiry-row-bar-wrap {
  flex: 1;
  height: 10rpx;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 5rpx;
  overflow: hidden;
}

.expiry-row-bar {
  height: 100%;
  border-radius: 5rpx;
  transition: width 0.4s ease;
}

.expiry-row-count {
  font-size: 22rpx;
  font-weight: 700;
  width: 28rpx;
  text-align: right;
  flex-shrink: 0;
}

.count-alert { color: #E07035; }
.count-warn  { color: #D4A843; }
.count-safe  { color: #5A8F5C; }
.count-zero  { color: $color-text-secondary; }

.expiry-dist-total {
  margin-top: 12rpx;
  padding-top: 10rpx;
  border-top: 1rpx solid rgba(0, 0, 0, 0.06);
}

.expiry-dist-total-text {
  font-size: 20rpx;
  color: $color-text-secondary;
}

/* ── Tab 切换 ── */
.main-tabs {
  display: flex;
  align-items: center;
  padding: 0 $spacing-page 16rpx;
  gap: 8rpx;
  flex-shrink: 0;
}
.main-tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  background-color: rgba(58, 90, 64, 0.06);
  transition: all 0.25s;
  &.active {
    background-color: $color-forest;
    .main-tab-text { color: #fff; }
  }
}

.main-tab-text {
  font-size: 26rpx;
  font-weight: 500;
  color: $color-text-secondary;
  transition: font-weight 0.2s, color 0.2s;
}
.main-tab.active .main-tab-text {
  font-weight: 700;
}

/* Tab 色点 */
.tab-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.dot-asset { background-color: $color-sage; }
.dot-expiry { background-color: $color-moss; }
.main-tab.active .tab-dot { background-color: rgba(255,255,255,0.8); }
.tab-badge {
  position: absolute;
  top: -6rpx;
  right: -6rpx;
  min-width: 32rpx;
  height: 32rpx;
  line-height: 32rpx;
  padding: 0 8rpx;
  border-radius: 16rpx;
  background-color: #C97C6D;
  color: #fff;
  font-size: 20rpx;
  font-weight: 700;
  text-align: center;
}
.tab-right-action {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.more-action {
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
}

.search-bar-input {
  flex: 1;
  font-size: 28rpx;
  color: $color-text-primary;
  height: 100%;
}


/* ══ 关键字高亮 ══ */
.hl-match {
  color: $color-forest !important;
  font-weight: 700;
}

.list-item-name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0;
}

.ec-name-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}

/* ══ 搜索空态 ══ */
.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 0 40rpx;
  gap: 16rpx;
}

.se-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-secondary;
}

.se-sub {
  font-size: 24rpx;
  color: $color-text-secondary;
  opacity: 0.6;
}

/* ── 排序切换按钮 ── */
.sort-toggle {
  display: flex;
  align-items: center;
  gap: 4rpx;
  height: 56rpx;
  padding: 0 16rpx;
  border-radius: $radius-md;
  background-color: rgba(58, 90, 64, 0.06);
  transition: background-color 0.2s;

  &:active {
    background-color: rgba(58, 90, 64, 0.15);
  }
}

.sort-label {
  font-size: 20rpx;
  color: $color-forest;
  font-weight: 600;
}

/* ── 视图切换按钮 ── */
.view-toggle {
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
  background-color: rgba(58, 90, 64, 0.06);
  transition: background-color 0.2s;

  &:active {
    background-color: rgba(58, 90, 64, 0.15);
  }
}

/* ── 资产列表 ── */
/* ── 自定义下拉刷新 ── */
.custom-refresher {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  height: 80px;
  width: 100%;
}
.refresher-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: $color-forest;
  opacity: 0.5;
  &.dot-spinning {
    opacity: 1;
    animation: dot-pulse 0.8s ease-in-out infinite;
  }
}
@keyframes dot-pulse {
  0%, 100% { transform: scale(1); opacity: 0.5; }
  50% { transform: scale(1.6); opacity: 1; }
}
.refresher-text {
  font-size: 24rpx;
  color: $color-text-secondary;
  transition: opacity 0.2s;
}
.refresher-active .refresher-text {
  color: $color-forest;
  font-weight: 500;
}

.tab-swiper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.tab-swiper-item {
  height: 100%;
  overflow: hidden;
}

.asset-list {
  height: 100%;
  overflow: hidden;
}

.asset-grid {
  display: flex;
  gap: 16rpx;
  padding: 0 $spacing-page;
  align-items: flex-start;
}

.grid-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

/* ── 骨架屏 ── */
.skeleton-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  padding: 0 $spacing-page;
}

.skeleton-card {
  width: calc(50% - 8rpx);
  height: 360rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* ── 空状态 ── */
/* ══════════════════════════════════════
   空态 — 叠牌设计
══════════════════════════════════════ */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 0 $spacing-page 80rpx;
  gap: 0;
  box-sizing: border-box;
}

/* ── 叠牌容器 ── */
.empty-fan {
  position: relative;
  width: 220rpx;
  height: 260rpx;
  margin-bottom: 48rpx;
}

.fan-card {
  position: absolute;
  width: 200rpx;
  height: 240rpx;
  border-radius: 24rpx;
  top: 0;
  left: 10rpx;
}

/* 后层：moss / sage 色调虚卡 */
.fan-back2 {
  background: rgba(163, 177, 138, 0.25);
  border: 1rpx solid rgba(163, 177, 138, 0.3);
  transform: rotate(-9deg) translate(-18rpx, 12rpx);
}
.fan-back1 {
  background: rgba(88, 129, 87, 0.18);
  border: 1rpx solid rgba(88, 129, 87, 0.2);
  transform: rotate(-3deg) translate(-6rpx, 4rpx);
}

/* 前层：正卡，有内容骨架 */
.fan-front {
  background: $color-bg-card;
  box-shadow: $shadow-card;
  border: 1rpx solid rgba(255, 255, 255, 0.92);
  transform: rotate(3deg);
  padding: 24rpx 20rpx 20rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

/* 资产卡骨架元素 */
.fan-thumb {
  width: 52rpx;
  height: 52rpx;
  border-radius: 12rpx;
  background: rgba(58, 90, 64, 0.10);
  align-self: flex-end;
}
.fan-lines {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 8rpx;
}
.fan-line {
  height: 14rpx;
  background: rgba(44, 44, 44, 0.08);
  border-radius: 7rpx;
  width: 100%;
}
.fan-line-short { width: 55%; }
.fan-bar {
  height: 8rpx;
  border-radius: 4rpx;
  background: rgba(58, 90, 64, 0.15);
  margin-top: auto;
  width: 70%;
}
.fan-bar-warn { background: rgba(212, 149, 106, 0.25); }

/* 到期卡特有：数字徽章 */
.fan-expiry-back2 {
  background: rgba(212, 149, 106, 0.15);
  border: 1rpx solid rgba(212, 149, 106, 0.2);
  transform: rotate(-9deg) translate(-18rpx, 12rpx);
}
.fan-expiry-back1 {
  background: rgba(212, 149, 106, 0.1);
  border: 1rpx solid rgba(212, 149, 106, 0.15);
  transform: rotate(-3deg) translate(-6rpx, 4rpx);
}
.fan-expiry-front {
  border-left: 5rpx solid rgba(212, 149, 106, 0.5) !important;
}
.fan-expiry-badge {
  display: flex;
  align-items: baseline;
  gap: 4rpx;
}
.fan-expiry-num {
  font-size: 52rpx;
  font-weight: 800;
  color: rgba(212, 149, 106, 0.5);
  line-height: 1;
  font-feature-settings: "tnum";
  letter-spacing: -0.03em;
}
.fan-expiry-unit {
  font-size: 20rpx;
  color: rgba(212, 149, 106, 0.5);
  font-weight: 600;
}

/* ── 文案区 ── */
.empty-headline {
  font-size: 34rpx;
  font-weight: 800;
  color: $color-text-primary;
  letter-spacing: -0.01em;
  margin-bottom: 12rpx;
}

.empty-desc {
  font-size: $font-small;
  color: $color-text-secondary;
  text-align: center;
  line-height: 1.6;
  padding: 0 20rpx;
  letter-spacing: 0.02em;
}

.empty-hint {
  font-size: 22rpx;
  color: $color-text-hint;
  margin-top: 24rpx;
  letter-spacing: 0.02em;
}

/* ── 旧样式清理（保留名称兼容性）── */
.empty-body, .empty-actions, .empty-cta,
.empty-or-row, .or-line, .or-text, .empty-manual,
.empty-ai-hero, .empty-ai-ring, .empty-ai-icon,
.empty-text, .empty-sub, .empty-btn, .empty-btn-ai, .empty-link { display: none; }

/* ── 列表视图 ── */
.asset-list-view {
  padding: 0 $spacing-page;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  background-color: transparent;
}

.asset-swipe-track > .list-item {
  flex: 1;
  min-width: 0;
}

.list-item {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: 24rpx 28rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  border: 1rpx solid rgba(255, 255, 255, 0.88);
  box-shadow: $shadow-card;
  transition: transform 0.1s;

  &:active { transform: scale(0.98); }
}

.list-item-thumb {
  width: 80rpx;
  height: 80rpx;
  border-radius: 14rpx;
  overflow: hidden;
  flex-shrink: 0;
  background-color: #F0EDE7;
}
.list-thumb-img {
  width: 100%;
  height: 100%;
}
.list-thumb-ph {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.list-thumb-char {
  font-size: 24rpx;
  font-weight: 700;
  line-height: 1;
}
.list-thumb-emoji {
  font-size: 30rpx;
  line-height: 1;
}

.list-item-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.list-item-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.list-item-meta {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.list-status-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.list-item-sub {
  font-size: 22rpx;
  color: $color-text-secondary;
}

.list-item-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4rpx;
}
.list-item-cpd {
  font-size: 28rpx;
  color: $color-forest;
  font-weight: 700;
  font-feature-settings: "tnum";
  letter-spacing: -0.02em;
}
.list-item-price {
  font-size: 20rpx;
  color: $color-text-secondary;
}

/* ── 到期 Tab 列表 ── */
.expiry-list-view {
  padding: 0 $spacing-page;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
/* ── 左滑删除 ── */
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(14rpx); }
  to   { opacity: 1; transform: translateY(0); }
}

.swipe-wrapper {
  overflow: hidden;
  border-radius: $radius-card;
  animation: fadeSlideUp 0.32s ease both;

  &:nth-child(1)  { animation-delay: 0ms; }
  &:nth-child(2)  { animation-delay: 45ms; }
  &:nth-child(3)  { animation-delay: 90ms; }
  &:nth-child(4)  { animation-delay: 135ms; }
  &:nth-child(5)  { animation-delay: 180ms; }
  &:nth-child(6)  { animation-delay: 215ms; }
  &:nth-child(7)  { animation-delay: 240ms; }
  &:nth-child(8)  { animation-delay: 260ms; }
  &:nth-child(n+9){ animation-delay: 275ms; }
}
.swipe-track {
  display: flex;
  align-items: stretch;
  width: calc(100% + 88px);
  gap: 8px;
  &.swipe-animated { transition: transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94); }
}
.swipe-track > .expiry-card {
  flex: 1;
  min-width: 0;
}
.swipe-delete-btn {
  flex-shrink: 0;
  width: 80px;
  border-radius: $radius-card;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #E8534A;
  &:active { background-color: #D04438; }
}
.swipe-delete-text {
  font-size: 26rpx;
  color: #fff;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.expiry-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx;
  background-color: $color-bg-card;
  border-radius: $radius-card;
  border: 1rpx solid rgba(255, 255, 255, 0.88);
  box-shadow: $shadow-card;
  border-left: 6rpx solid #A3B18A;
  &.urgency-warning { border-left-color: #D4B06A; }
  &.urgency-danger { border-left-color: #D4956A; }
  &.urgency-expired { border-left-color: #C97C6D; background-color: rgba(201,124,109,0.04); }
}
.ec-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
  flex: 1;
  min-width: 0;
}

.ec-info {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  min-width: 0;
}
.ec-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ec-type {
  font-size: 22rpx;
  color: $color-text-secondary;
}
.ec-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.ec-days-num {
  font-size: 44rpx;
  font-weight: 800;
  color: $color-text-primary;
  line-height: 1.1;
  font-feature-settings: "tnum";
  letter-spacing: -0.03em;
}
.urgency-danger .ec-days-num,
.urgency-expired .ec-days-num { color: #C97C6D; }
.urgency-warning .ec-days-num { color: #D4956A; }
.ec-days-unit {
  font-size: 20rpx;
  color: $color-text-secondary;
}

.ec-days-overdue-label {
  font-size: 20rpx;
  font-weight: 600;
}

/* ── 到期列表底部添加入口 ── */
.expiry-add-entry {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 28rpx 0;
  border-radius: $radius-card;
  border: 2rpx dashed rgba(58, 90, 64, 0.25);
  background-color: rgba(58, 90, 64, 0.03);
  transition: all 0.15s;
  &:active {
    background-color: rgba(58, 90, 64, 0.08);
    transform: scale(0.98);
  }
}
.expiry-add-plus {
  font-size: 36rpx;
  font-weight: 300;
  color: $color-forest;
  line-height: 1;
}
.expiry-add-text {
  font-size: 26rpx;
  font-weight: 600;
  color: $color-forest;
}

.list-bottom-pad {
  height: calc(180rpx + env(safe-area-inset-bottom));
}
</style>
