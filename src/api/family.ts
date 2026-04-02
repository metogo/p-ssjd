import { supabase, dbQuery } from './supabase'
import type { Family, FamilyMember, Asset } from '../types/database.types'

export const familyApi = {
  async getByUserId(userId: string): Promise<Family | null> {
    const { data } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', userId)
      .single()
    if (!data?.family_id) return null
    return dbQuery<Family>(() =>
      supabase.from('families').select('*').eq('id', data.family_id).single()
    )
  },

  async create(name: string, ownerId: string): Promise<Family> {
    return dbQuery<Family>(() =>
      supabase.from('families').insert({ name, owner_id: ownerId }).select().single()
    )
  },

  async joinByInviteCode(inviteCode: string, userId: string): Promise<Family> {
    // 找到家庭
    const family = await dbQuery<Family>(() =>
      supabase.from('families').select('*').eq('invite_code', inviteCode).single()
    )
    // 加入成员
    await dbQuery(() =>
      supabase.from('family_members').insert({ family_id: family.id, user_id: userId, role: 'member' })
    )
    return family
  },

  async getMembers(familyId: string): Promise<FamilyMember[]> {
    return dbQuery<FamilyMember[]>(() =>
      supabase
        .from('family_members')
        .select('*')
        .eq('family_id', familyId)
        .order('joined_at', { ascending: true })
    )
  },

  async removeMember(familyId: string, userId: string): Promise<void> {
    await dbQuery(() =>
      supabase
        .from('family_members')
        .delete()
        .eq('family_id', familyId)
        .eq('user_id', userId)
    )
  },

  async getSharedAssets(familyId: string): Promise<Asset[]> {
    return dbQuery<Asset[]>(() =>
      supabase
        .from('assets')
        .select('*')
        .eq('family_id', familyId)
        .eq('is_shared', true)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
    )
  },
}
