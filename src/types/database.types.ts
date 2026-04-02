/**
 * 数据库 TypeScript 类型定义
 *
 * 此文件格式与 `supabase gen types typescript` 输出兼容。
 * 当有真实 Supabase 项目时，使用以下命令自动覆盖：
 *   npx supabase gen types typescript --project-id <your-project-id> > src/types/database.types.ts
 *
 * [Source: architecture.md#Data Architecture]
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          wechat_openid: string | null
          created_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          wechat_openid?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          display_name?: string | null
          wechat_openid?: string | null
          created_at?: string
        }
      }
      families: {
        Row: {
          id: string
          name: string
          owner_id: string
          invite_code: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          owner_id: string
          invite_code?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          invite_code?: string | null
          created_at?: string
        }
      }
      family_members: {
        Row: {
          family_id: string
          user_id: string
          role: 'admin' | 'member'
          joined_at: string
        }
        Insert: {
          family_id: string
          user_id: string
          role?: 'admin' | 'member'
          joined_at?: string
        }
        Update: {
          family_id?: string
          user_id?: string
          role?: 'admin' | 'member'
          joined_at?: string
        }
      }
      assets: {
        Row: {
          id: string
          user_id: string
          name: string
          category: string | null
          purchase_price: number | null
          purchase_date: string | null
          preset_lifespan_days: number | null
          status: 'active' | 'idle' | 'scrapped' | 'sold'
          sale_price: number | null
          image_url: string | null
          is_shared: boolean
          family_id: string | null
          expiry_date: string | null
          expiry_type: string | null
          expiry_remind_days: number | null
          source?: 'ai_ocr' | 'ai_text' | 'manual'
          deleted_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          category?: string | null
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
          source?: 'ai_ocr' | 'ai_text' | 'manual'
          deleted_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          category?: string | null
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
          source?: 'ai_ocr' | 'ai_text' | 'manual'
          deleted_at?: string | null
          created_at?: string
        }
      }
      user_memberships: {
        Row: {
          id: string
          user_id: string
          plan_type: 'free' | 'trial' | 'monthly' | 'lifetime'
          trial_start_at: string | null
          trial_end_at: string | null
          paid_at: string | null
          expires_at: string | null
          wx_transaction_id: string | null
          ai_ocr_used_count: number
          ai_ocr_reset_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          plan_type?: 'free' | 'trial' | 'monthly' | 'lifetime'
          trial_start_at?: string | null
          trial_end_at?: string | null
          paid_at?: string | null
          expires_at?: string | null
          wx_transaction_id?: string | null
          ai_ocr_used_count?: number
          ai_ocr_reset_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          plan_type?: 'free' | 'trial' | 'monthly' | 'lifetime'
          trial_start_at?: string | null
          trial_end_at?: string | null
          paid_at?: string | null
          expires_at?: string | null
          wx_transaction_id?: string | null
          ai_ocr_used_count?: number
          ai_ocr_reset_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      payment_orders: {
        Row: {
          id: string
          user_id: string
          plan_type: 'monthly' | 'lifetime'
          amount_cents: number
          status: 'pending' | 'paid' | 'failed' | 'refunded'
          wx_prepay_id: string | null
          wx_transaction_id: string | null
          wx_pay_time: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          plan_type: 'monthly' | 'lifetime'
          amount_cents: number
          status?: 'pending' | 'paid' | 'failed' | 'refunded'
          wx_prepay_id?: string | null
          wx_transaction_id?: string | null
          wx_pay_time?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          plan_type?: 'monthly' | 'lifetime'
          amount_cents?: number
          status?: 'pending' | 'paid' | 'failed' | 'refunded'
          wx_prepay_id?: string | null
          wx_transaction_id?: string | null
          wx_pay_time?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      maintenance_records: {
        Row: {
          id: string
          asset_id: string
          user_id: string
          description: string
          record_date: string
          created_at: string
        }
        Insert: {
          id?: string
          asset_id: string
          user_id: string
          description: string
          record_date: string
          created_at?: string
        }
        Update: {
          id?: string
          asset_id?: string
          user_id?: string
          description?: string
          record_date?: string
          created_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// ============================================================
// 便捷类型别名（从 Database 类型推导）
// ============================================================

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export type Family = Database['public']['Tables']['families']['Row']
export type FamilyInsert = Database['public']['Tables']['families']['Insert']
export type FamilyUpdate = Database['public']['Tables']['families']['Update']

export type FamilyMember = Database['public']['Tables']['family_members']['Row']
export type FamilyMemberInsert = Database['public']['Tables']['family_members']['Insert']

export type Asset = Database['public']['Tables']['assets']['Row']
export type AssetInsert = Database['public']['Tables']['assets']['Insert']
export type AssetUpdate = Database['public']['Tables']['assets']['Update']

export type MaintenanceRecord = Database['public']['Tables']['maintenance_records']['Row']
export type MaintenanceRecordInsert = Database['public']['Tables']['maintenance_records']['Insert']
export type MaintenanceRecordUpdate = Database['public']['Tables']['maintenance_records']['Update']

export type UserMembership = Database['public']['Tables']['user_memberships']['Row']
export type UserMembershipInsert = Database['public']['Tables']['user_memberships']['Insert']
export type UserMembershipUpdate = Database['public']['Tables']['user_memberships']['Update']

export type PaymentOrder = Database['public']['Tables']['payment_orders']['Row']
export type PaymentOrderInsert = Database['public']['Tables']['payment_orders']['Insert']
