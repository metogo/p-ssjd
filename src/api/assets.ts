import { supabase, dbQuery, supabaseRestPatch, supabaseRestPatchMany, supabaseRestPatchByIds } from './supabase'
import type { Asset } from '../types/database.types'
import type { CreateAssetInput, UpdateAssetInput } from '../types/api'

export const assetsApi = {
  async list(userId: string): Promise<Asset[]> {
    return dbQuery<Asset[]>(() =>
      supabase
        .from('assets')
        .select('*')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
    )
  },

  async create(data: CreateAssetInput & { user_id: string }): Promise<Asset> {
    return dbQuery<Asset>(() =>
      supabase.from('assets').insert(data).select().single()
    )
  },

  async update(id: string, data: UpdateAssetInput): Promise<Asset> {
    if (!id) throw new Error('[API] assetsApi.update: id is required')
    return supabaseRestPatch<Asset>('assets', { id }, data as Record<string, unknown>)
  },

  async softDelete(id: string): Promise<void> {
    if (!id) throw new Error('[API] assetsApi.softDelete: id is required')
    await supabaseRestPatch('assets', { id }, { deleted_at: new Date().toISOString() })
  },

  async softDeleteByUser(userId: string): Promise<void> {
    if (!userId) throw new Error('[API] assetsApi.softDeleteByUser: userId is required')
    await supabaseRestPatchMany('assets', { user_id: userId }, { deleted_at: new Date().toISOString() })
  },

  async softDeleteByIds(ids: string[]): Promise<void> {
    if (!ids.length) return
    await supabaseRestPatchByIds('assets', ids, { deleted_at: new Date().toISOString() })
  },

  async getById(id: string): Promise<Asset> {
    return dbQuery<Asset>(() =>
      supabase.from('assets').select('*').eq('id', id).single()
    )
  },
}
