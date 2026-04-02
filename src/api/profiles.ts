import { supabase, dbQuery, supabaseRestPatch } from './supabase'
import type { Profile } from '../types/database.types'

export const profilesApi = {
  async get(userId: string): Promise<Profile> {
    return dbQuery<Profile>(() =>
      supabase.from('profiles').select('*').eq('id', userId).single()
    )
  },

  async update(userId: string, data: { display_name?: string | null }): Promise<Profile> {
    return supabaseRestPatch<Profile>('profiles', { id: userId }, data as Record<string, unknown>)
  },
}
