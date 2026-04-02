import { supabase, dbQuery } from './supabase'
import type { MaintenanceRecord } from '../types/database.types'

export const maintenanceApi = {
  async list(familyId: string): Promise<MaintenanceRecord[]> {
    // 获取家庭内所有共享资产的维护记录
    const { data: assetIds } = await supabase
      .from('assets')
      .select('id')
      .eq('family_id', familyId)
      .eq('is_shared', true)
      .is('deleted_at', null)
    const ids = (assetIds ?? []).map((a: any) => a.id)
    if (!ids.length) return []
    return dbQuery<MaintenanceRecord[]>(() =>
      supabase
        .from('maintenance_records')
        .select('*')
        .in('asset_id', ids)
        .order('record_date', { ascending: false })
        .limit(50)
    )
  },

  async listByAsset(assetId: string): Promise<MaintenanceRecord[]> {
    return dbQuery<MaintenanceRecord[]>(() =>
      supabase
        .from('maintenance_records')
        .select('*')
        .eq('asset_id', assetId)
        .order('record_date', { ascending: false })
    )
  },

  async create(data: { asset_id: string; user_id: string; description: string; record_date: string }): Promise<MaintenanceRecord> {
    return dbQuery<MaintenanceRecord>(() =>
      supabase.from('maintenance_records').insert(data).select().single()
    )
  },

  async delete(id: string): Promise<void> {
    await dbQuery(() =>
      supabase.from('maintenance_records').delete().eq('id', id)
    )
  },
}
