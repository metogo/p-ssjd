/**
 * API 请求/响应类型定义
 * [Source: architecture.md#API & Communication Patterns]
 */

import type { ConfidenceLevel } from './app'

// ============================================================
// 资产 API
// ============================================================

/** 创建资产的输入参数 */
export interface CreateAssetInput {
  name: string
  category?: string
  purchase_price?: number | null
  purchase_date?: string | null   // ISO 8601: 'YYYY-MM-DD'
  preset_lifespan_days?: number | null
  image_url?: string | null
  is_shared?: boolean
  family_id?: string | null
  expiry_date?: string | null     // ISO 8601: 'YYYY-MM-DD'
  expiry_type?: string | null
  expiry_remind_days?: number | null
  source?: 'ai_ocr' | 'ai_text' | 'manual'
}

/** 更新资产的输入参数 */
export interface UpdateAssetInput {
  name?: string
  category?: string
  purchase_price?: number | null
  purchase_date?: string | null
  preset_lifespan_days?: number | null
  status?: 'active' | 'idle' | 'scrapped' | 'sold'
  sale_price?: number | null
  image_url?: string | null
  is_shared?: boolean
  family_id?: string | null
  expiry_date?: string | null
  expiry_type?: string | null
  expiry_remind_days?: number | null
  deleted_at?: string | null      // 软删除
}

// ============================================================
// AI OCR 云函数
// ============================================================

/** 单字段识别置信度结果 */
export interface FieldConfidence {
  value: string
  level: ConfidenceLevel
}

/** 云函数 ai-ocr 返回的结构化识别结果 */
export interface OcrResult {
  name: FieldConfidence
  price: FieldConfidence
  purchaseDate: FieldConfidence
  rawText?: string               // 原始 OCR 文字（调试用）
}

/** 云函数 ai-ocr 的请求参数 */
export interface OcrRequest {
  filePath: string               // 微信临时文件路径
}

// ============================================================
// 微信登录云函数
// ============================================================

/** 云函数 login 返回的认证结果 */
export interface LoginResult {
  access_token: string
  refresh_token: string
  user: {
    id: string
    wechat_openid: string
  }
}

// ============================================================
// 维护记录 API
// ============================================================

export interface CreateMaintenanceInput {
  asset_id: string
  description: string
  record_date: string            // ISO 8601: 'YYYY-MM-DD'
}

// ============================================================
// 家庭 API
// ============================================================

export interface CreateFamilyInput {
  name: string
}

export interface JoinFamilyInput {
  invite_code: string
}
