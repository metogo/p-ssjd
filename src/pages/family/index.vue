<template>
  <view class="family-page">
    <!-- 未登录 / 未加入家庭状态 -->
    <view v-if="!authStore.isLoggedIn || !familyStore.currentFamily" class="no-family">
      <view class="no-family-badge">
        <view class="nf-house">
          <view class="nf-roof"></view>
          <view class="nf-wall"></view>
          <view class="nf-door"></view>
        </view>
      </view>
      <text class="no-family-title">{{ !authStore.isLoggedIn ? '还没有家庭空间' : !membershipStore.canAccessFamily() ? '家庭共享 · VIP 专属' : '还没有家庭空间' }}</text>
      <text class="no-family-sub">{{ !authStore.isLoggedIn ? '登录后体验家庭共享功能' : !membershipStore.canAccessFamily() ? '和家人一起管理物品，共享资产记录与到期提醒' : '创建或加入家庭，共享资产记录' }}</text>
      <view v-if="!membershipStore.canAccessFamily() && authStore.isLoggedIn" class="nf-perks">
        <view class="nf-perk"><view class="nf-dot"></view><text class="nf-perk-text">最多 20 位家庭成员</text></view>
        <view class="nf-perk"><view class="nf-dot"></view><text class="nf-perk-text">共享资产与到期追踪</text></view>
        <view class="nf-perk"><view class="nf-dot"></view><text class="nf-perk-text">每位成员独立管理</text></view>
      </view>
      <button v-if="!authStore.isLoggedIn" class="create-btn" @tap="goLogin">去登录</button>
      <button v-else-if="!membershipStore.canAccessFamily()" class="create-btn create-btn-vip" @tap="goMembership">开通 VIP 解锁</button>
      <button v-else class="create-btn" @tap="goCreate">创建 / 加入家庭</button>
    </view>

    <!-- 已有家庭 -->
    <template v-else>
      <!-- 顶部家庭信息 -->
      <view class="family-header">
        <view>
          <text class="family-name">{{ familyStore.currentFamily?.name || '' }}</text>
          <text class="member-count">{{ familyStore.members.length }}/20 位成员</text>
        </view>
        <button
          v-if="familyStore.currentFamily"
          class="invite-btn"
          :disabled="familyStore.members.length >= 20"
          @tap="goInvite"
        >
          {{ familyStore.members.length >= 20 ? '已满员' : '邀请' }}
        </button>
      </view>

      <!-- Tab 切换 -->
      <view class="tab-bar">
        <view
          v-for="tab in tabs"
          :key="tab.key"
          class="tab-item"
          :class="{ active: currentTab === tab.key }"
          @tap="currentTab = tab.key"
        >
          {{ tab.label }}
        </view>
      </view>

      <!-- Story 5.2：家庭共享资产 -->
      <scroll-view
        v-if="currentTab === 'assets'"
        class="tab-content"
        scroll-y
        :refresher-enabled="true"
        :refresher-triggered="refreshing"
        @refresherrefresh="handleRefresh"
      >
        <view v-if="familyStore.loading" class="loading-hint">加载中...</view>
        <view v-else-if="!familyStore.sharedAssets.length" class="empty-hint">
          <text>暂无共享资产</text>
          <text class="empty-sub">录入资产时开启「共享至家庭空间」</text>
        </view>
        <view v-else class="assets-list">
          <view
            v-for="asset in familyStore.sharedAssets"
            :key="asset.id"
            class="shared-asset-item"
            @tap="goAssetDetail(asset.id)"
          >
            <view class="item-body">
              <text class="item-name">{{ asset.name }}</text>
              <text class="item-date">购入 {{ asset.purchase_date }}</text>
            </view>
            <view class="item-right">
              <text class="item-cpd">¥{{ calcCPDDisplay(asset) }}/天</text>
              <text class="item-arrow">›</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- Story 5.3：动态流（维护记录） -->
      <scroll-view
        v-if="currentTab === 'feed'"
        class="tab-content"
        scroll-y
        :refresher-enabled="true"
        :refresher-triggered="refreshing"
        @refresherrefresh="handleRefresh"
      >
        <view class="feed-header">
          <text class="feed-title">维护记录</text>
          <button class="add-record-btn" @tap="goAddRecord">+ 添加</button>
        </view>
        <view v-if="!familyStore.maintenanceRecords.length" class="empty-hint">
          <text>这里会记录家里每一件物品被照料的时刻</text>
        </view>
        <view v-else class="feed-list">
          <view
            v-for="record in familyStore.maintenanceRecords"
            :key="record.id"
            class="feed-item"
          >
            <view class="feed-item-body">
              <text class="record-date">{{ record.record_date }}</text>
              <text class="record-desc">{{ record.description }}</text>
            </view>
            <button class="delete-record-btn" @tap="deleteRecord(record.id)">删除</button>
          </view>
        </view>
      </scroll-view>

      <!-- Story 5.4：成员管理 -->
      <scroll-view v-if="currentTab === 'members'" class="tab-content" scroll-y>
        <view class="members-list">
          <view
            v-for="member in familyStore.members"
            :key="member.user_id"
            class="member-item"
          >
            <view class="member-avatar">
              {{ member.user_id.slice(0, 1).toUpperCase() }}
            </view>
            <view class="member-info">
              <text class="member-id">{{ member.user_id.slice(0, 8) }}...</text>
              <text class="member-role">{{ member.role === 'admin' ? '管理员' : '成员' }}</text>
            </view>
            <button
              v-if="isAdmin && member.user_id !== authStore.userId"
              class="remove-btn"
              @tap="removeMember(member.user_id)"
            >
              移除
            </button>
          </view>
        </view>

        <!-- 退出家庭 -->
        <view class="leave-block">
          <button class="leave-btn" @tap="handleLeave">退出家庭</button>
        </view>
      </scroll-view>
    </template>

  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useFamilyStore } from '../../stores/useFamilyStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useAssetStore } from '../../stores/useAssetStore'
import { useMembershipStore } from '../../stores/useMembershipStore'
import { calcCPD } from '../../utils/cpd'
import type { Asset } from '../../types/database.types'

const familyStore = useFamilyStore()
const authStore = useAuthStore()
const assetStore = useAssetStore()
const membershipStore = useMembershipStore()
const currentTab = ref<'assets' | 'feed' | 'members'>('assets')
const refreshing = ref(false)

const tabs = [
  { key: 'assets', label: '共享资产' },
  { key: 'feed', label: '维护记录' },
  { key: 'members', label: '成员' },
] as const

const isAdmin = computed(() =>
  familyStore.members.find(m => m.user_id === authStore.userId)?.role === 'admin'
)

function calcCPDDisplay(asset: Asset): string {
  const cpd = calcCPD(asset.purchase_price, asset.preset_lifespan_days)
  return cpd < 10 ? cpd.toFixed(2) : cpd.toFixed(1)
}

async function handleRefresh() {
  refreshing.value = true
  await familyStore.fetchFamily()
  refreshing.value = false
}

function goLogin() { uni.navigateTo({ url: '/pages/login/index' }) }
function goMembership() { uni.navigateTo({ url: '/pages/membership/index' }) }
function goCreate() { uni.navigateTo({ url: '/pages/family-create/index' }) }
function goInvite() { uni.navigateTo({ url: '/pages/family-invite/index' }) }
function goAssetDetail(id: string) { uni.navigateTo({ url: `/pages/asset-detail/index?id=${encodeURIComponent(id)}` }) }
function goAddRecord() {
  if (!familyStore.currentFamily) return
  uni.navigateTo({ url: `/pages/maintenance-add/index?familyId=${familyStore.currentFamily.id}` })
}

async function deleteRecord(id: string) {
  const confirmed = await new Promise<boolean>((res) => {
    uni.showModal({
      title: '删除记录',
      content: '确认删除这条维护记录？',
      confirmColor: '#C97C6D',
      success: (r) => res(r.confirm),
    })
  })
  if (!confirmed) return
  try {
    await familyStore.deleteMaintenanceRecord(id)
    uni.showToast({ title: '已删除', icon: 'success' })
  } catch {
    //
  }
}

async function removeMember(userId: string) {
  const confirmed = await new Promise<boolean>((res) => {
    uni.showModal({
      title: '移除成员',
      content: '确认移除该成员？',
      confirmColor: '#C97C6D',
      success: (r) => res(r.confirm),
    })
  })
  if (!confirmed) return
  try {
    await familyStore.removeMember(userId)
    uni.showToast({ title: '已移除', icon: 'success' })
  } catch {
    //
  }
}

async function handleLeave() {
  const confirmed = await new Promise<boolean>((res) => {
    uni.showModal({
      title: '退出家庭',
      content: '确认退出当前家庭空间？退出后共享资产不再可见。',
      confirmText: '退出',
      confirmColor: '#C97C6D',
      success: (r) => res(r.confirm),
    })
  })
  if (!confirmed) return
  await familyStore.leaveFamily()
  uni.showToast({ title: '已退出家庭', icon: 'success' })
}

onMounted(() => {
  if (authStore.isLoggedIn) familyStore.fetchFamily()
})
onShow(() => {
  if (authStore.isLoggedIn) familyStore.fetchFamily()
})
</script>

<style lang="scss" scoped>
.family-page {
  min-height: 100vh;
  background-color: $color-bg-base;
}

.no-family {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx $spacing-page;
  gap: $spacing-md;
}

.no-family-badge {
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(58, 90, 64, 0.08), rgba(58, 90, 64, 0.15));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8rpx;
}

.nf-house {
  position: relative;
  width: 44rpx;
  height: 44rpx;
}
.nf-roof {
  position: absolute;
  top: 0; left: 50%;
  width: 0; height: 0;
  border-left: 24rpx solid transparent;
  border-right: 24rpx solid transparent;
  border-bottom: 18rpx solid $color-forest;
  transform: translateX(-50%);
}
.nf-wall {
  position: absolute;
  bottom: 0; left: 50%;
  width: 36rpx; height: 24rpx;
  background: $color-forest;
  border-radius: 0 0 4rpx 4rpx;
  transform: translateX(-50%);
}
.nf-door {
  position: absolute;
  bottom: 0; left: 50%;
  width: 12rpx; height: 16rpx;
  background: $color-bg-card;
  border-radius: 6rpx 6rpx 0 0;
  transform: translateX(-50%);
}

.no-family-title {
  font-size: 34rpx;
  font-weight: 700;
  color: $color-text-primary;
}

.no-family-sub {
  font-size: 26rpx;
  color: $color-text-secondary;
  text-align: center;
  line-height: 1.6;
  padding: 0 32rpx;
}

.nf-perks {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  padding: 24rpx 32rpx;
  border-radius: $radius-card;
  background: rgba(196, 164, 109, 0.06);
  width: 100%;
  max-width: 460rpx;
}
.nf-perk {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.nf-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: #C4A46D;
  flex-shrink: 0;
}
.nf-perk-text {
  font-size: 24rpx;
  color: $color-text-primary;
  font-weight: 500;
}

.create-btn {
  background-color: $color-forest;
  color: $color-mist;
  border: none;
  border-radius: $radius-btn;
  padding: $spacing-sm $spacing-xl;
  font-size: $font-body;
  font-weight: 600;
  margin-top: $spacing-md;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }

  &.create-btn-vip {
    background: linear-gradient(135deg, #C4A46D, #D4B87A);
    color: #fff;
  }
}

.family-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $spacing-lg $spacing-page $spacing-sm;
  background-color: $color-bg-card;
}

.family-name {
  font-size: 32rpx;
  font-weight: 700;
  color: $color-text-primary;
  display: block;
}

.member-count {
  font-size: $font-small;
  color: $color-text-secondary;
}

.invite-btn {
  background-color: $color-forest;
  color: $color-mist;
  border: none;
  border-radius: $radius-full;
  padding: $spacing-xs $spacing-lg;
  font-size: $font-small;
  &::after { border: none; }
}

.tab-bar {
  display: flex;
  background-color: $color-bg-card;
  border-bottom: 2rpx solid $color-mist;
  padding: 0 $spacing-page;
}

.tab-item {
  flex: 1;
  text-align: center;
  padding: $spacing-sm 0;
  font-size: $font-small;
  color: $color-text-secondary;
  position: relative;

  &.active {
    color: $color-forest;
    font-weight: 600;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 20%;
      width: 60%;
      height: 4rpx;
      background-color: $color-forest;
      border-radius: $radius-full;
    }
  }
}

.tab-content {
  flex: 1;
  height: calc(100vh - 240rpx);
}

.loading-hint, .empty-hint {
  padding: $spacing-xl;
  text-align: center;
  color: $color-text-secondary;
  font-size: $font-body;
}

.empty-hint {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.empty-sub { font-size: $font-small; }

.assets-list {
  padding: $spacing-md $spacing-page;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.shared-asset-item {
  background-color: $color-bg-card;
  border-radius: $radius-md;
  padding: $spacing-md;
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.item-body { flex: 1; }

.item-name {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
  display: block;
}

.item-date { font-size: $font-small; color: $color-text-secondary; }

.item-right {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
}

.item-cpd {
  font-size: $font-small;
  color: $color-forest;
  font-weight: 600;
}

.item-arrow { font-size: 32rpx; color: $color-text-secondary; }

.feed-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $spacing-md $spacing-page;
}

.feed-title {
  font-size: 28rpx;
  font-weight: 600;
  color: $color-text-primary;
}

.add-record-btn {
  background-color: $color-forest;
  color: $color-mist;
  border: none;
  border-radius: $radius-full;
  padding: $spacing-xs $spacing-md;
  font-size: $font-small;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}

.feed-list {
  padding: 0 $spacing-page $spacing-lg;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.feed-item {
  background-color: $color-bg-card;
  border-radius: $radius-md;
  padding: $spacing-md;
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.feed-item-body { flex: 1; }

.record-date { font-size: $font-small; color: $color-text-secondary; display: block; }

.record-desc {
  font-size: 28rpx;
  color: $color-text-primary;
}

.delete-record-btn {
  background: none;
  border: none;
  color: $color-alert;
  font-size: $font-small;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}

.members-list {
  padding: $spacing-md $spacing-page;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.member-item {
  background-color: $color-bg-card;
  border-radius: $radius-md;
  padding: $spacing-md;
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.member-avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: $radius-full;
  background-color: $color-moss;
  color: $color-mist;
  font-size: 28rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.member-info { flex: 1; }

.member-id { font-size: 26rpx; color: $color-text-primary; display: block; }

.member-role {
  font-size: $font-small;
  color: $color-text-secondary;
}

.remove-btn {
  background: none;
  border: 2rpx solid $color-alert;
  color: $color-alert;
  border-radius: $radius-full;
  font-size: $font-small;
  padding: $spacing-xs $spacing-md;
  &::after { border: none; }
}

.leave-block {
  padding: $spacing-lg $spacing-page;
}

.leave-btn {
  width: 100%;
  height: 88rpx;
  border-radius: $radius-btn;
  background: none;
  border: 2rpx solid $color-alert;
  color: $color-alert;
  font-size: $font-body;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  &::after { border: none; }
}
</style>
