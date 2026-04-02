/**
 * 录入成功触觉 + 视觉反馈统一入口
 * [Source: architecture.md#Process Patterns]
 * 所有录入成功场景统一调用此函数
 */
export async function onAssetCreatedSuccess(): Promise<void> {
  // 轻震动（微信小程序 API）
  try {
    uni.vibrateShort({ type: 'light' })
  } catch {
    // 部分机型不支持，静默处理
  }
}
