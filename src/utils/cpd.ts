/**
 * CPD（Cost Per Day）计算工具
 *
 * ⚠️ 唯一标准实现 — 所有 CPD 相关计算必须引用此文件，禁止内联计算
 * [Source: architecture.md#Format Patterns]
 */

/**
 * 计算每日持有成本（CPD: Cost Per Day）
 * @param purchasePrice 购入金额（元）
 * @param lifespanDays 预设寿命（天），必须 > 0
 * @returns CPD（元/天），保留两位小数；输入非法时返回 0
 */
export function calcCPD(purchasePrice: number, lifespanDays: number): number {
  if (lifespanDays <= 0 || purchasePrice < 0) return 0
  return Math.round((purchasePrice / lifespanDays) * 100) / 100
}

/**
 * 计算资产剩余价值
 * @param purchasePrice 购入金额（元）
 * @param cpd 每日持有成本（元/天）
 * @param heldDays 已持有天数
 * @returns 剩余价值（元），最低为 0，保留两位小数
 */
export function calcResidualValue(
  purchasePrice: number,
  cpd: number,
  heldDays: number
): number {
  if (purchasePrice < 0 || heldDays < 0) return 0
  return Math.max(0, Math.round((purchasePrice - cpd * heldDays) * 100) / 100)
}

/**
 * 计算资产已消耗寿命百分比
 * @param heldDays 已持有天数
 * @param lifespanDays 预设寿命（天），必须 > 0
 * @returns 消耗百分比（0-100 整数）；lifespanDays <= 0 时返回 0
 */
export function calcConsumedPercent(heldDays: number, lifespanDays: number): number {
  if (lifespanDays <= 0 || heldDays < 0) return 0
  return Math.min(100, Math.round((heldDays / lifespanDays) * 100))
}

/**
 * 计算已持有天数（从购入日期到今天）
 * ⚠️ 必须配合 dayjs 使用，不使用原生 Date 差值计算
 * 使用方: import dayjs from 'dayjs'; const days = dayjs().diff(dayjs(purchaseDate), 'day')
 * 此处仅作类型辅助，实际调用由调用方结合 dayjs 完成
 */
export function calcHeldDays(purchaseDateStr: string): number {
  // 将购入日期解析为本地时间午夜，避免纯日期字符串被解析为 UTC 导致 UTC+8 下差1天
  const parts = purchaseDateStr.split('-').map(Number)
  const purchase = new Date(parts[0], parts[1] - 1, parts[2]).getTime()
  const now = new Date().setHours(0, 0, 0, 0)
  const diffMs = now - purchase
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
}

/**
 * 将纯日期字符串（YYYY-MM-DD）解析为本地时间午夜的时间戳
 * 避免 new Date("YYYY-MM-DD") 被解析为 UTC 午夜，在 UTC+8 环境下引发 ±1 天误差
 */
export function parseDateToLocalMs(dateStr: string): number {
  const parts = dateStr.split('-').map(Number)
  return new Date(parts[0], parts[1] - 1, parts[2]).getTime()
}
