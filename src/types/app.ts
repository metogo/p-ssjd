/**
 * 业务枚举与应用层类型
 * [Source: architecture.md#Frontend Architecture]
 */

// 资产状态
export type AssetStatus = 'active' | 'idle' | 'scrapped' | 'sold'

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  active: '在用',
  idle: '闲置',
  scrapped: '报废',
  sold: '已售出',
}

// AI 识别置信度
export type ConfidenceLevel = 'high' | 'low' | 'missing'

// 家庭成员角色
export type FamilyRole = 'admin' | 'member'

// 加载状态（三态）
export type LoadingState = 'idle' | 'loading' | 'error'

// 品类类型
export type AssetCategory =
  | '数码产品'
  | '家用电器'
  | '服装鞋包'
  | '家具'
  | '运动器材'
  | '攀岩安全装备'
  | '证件证书'
  | '消防器材'
  | '药品急救'
  | '其他'

// 到期类型（自由文本，预设标签仅作为前端快捷选项）
export const EXPIRY_TYPE_PRESETS = [
  { label: '安全装备', icon: '🧗' },
  { label: '证件证书', icon: '📋' },
  { label: '保修期', icon: '🛡️' },
  { label: '食品保质期', icon: '🍱' },
  { label: '药品有效期', icon: '💊' },
]

// CPD 展示数据（前端计算，不存储）
export interface AssetCPDInfo {
  cpd: number                   // 每日持有成本（元/天）
  residualValue: number         // 剩余价值（元）
  consumedPercent: number       // 已消耗寿命百分比（0-100）
  heldDays: number              // 已持有天数
}

// 到期展示数据（前端计算，不存储）
export interface AssetExpiryInfo {
  daysRemaining: number         // 距到期剩余天数（负数=已过期）
  totalDays: number             // 从创建到到期的总天数
  consumedPercent: number       // 已消耗百分比（0-100）
  urgency: 'safe' | 'warning' | 'danger' | 'expired'
}
