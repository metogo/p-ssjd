import { defineStore } from 'pinia'
import { ref } from 'vue'

const FETCH_THROTTLE_MS = 30_000 // 30 秒内不重复拉取
import { familyApi } from '../api/family'
import { maintenanceApi } from '../api/maintenance'
import { useAuthStore } from './useAuthStore'
import type { Family, FamilyMember, MaintenanceRecord, Asset } from '../types/database.types'

export const useFamilyStore = defineStore('family', () => {
  const currentFamily = ref<Family | null>(null)
  const members = ref<FamilyMember[]>([])
  const sharedAssets = ref<Asset[]>([])
  const maintenanceRecords = ref<MaintenanceRecord[]>([])
  const loading = ref(false)
  let lastFetchedAt = 0

  async function fetchFamily(): Promise<void> {
    const auth = useAuthStore()
    if (!auth.userId) return
    const now = Date.now()
    if (now - lastFetchedAt < FETCH_THROTTLE_MS && currentFamily.value) return
    loading.value = true
    try {
      currentFamily.value = await familyApi.getByUserId(auth.userId)
      if (currentFamily.value) {
        await Promise.all([
          fetchMembers(currentFamily.value.id),
          fetchSharedAssets(currentFamily.value.id),
          fetchMaintenanceRecords(currentFamily.value.id),
        ])
      }
      lastFetchedAt = Date.now()
    } catch {
      // error handled by api layer
    } finally {
      loading.value = false
    }
  }

  async function createFamily(name: string): Promise<void> {
    const auth = useAuthStore()
    loading.value = true
    try {
      currentFamily.value = await familyApi.create(name, auth.userId)
      // 自动加入为 admin（数据库触发器处理）
      members.value = await familyApi.getMembers(currentFamily.value.id)
    } finally {
      loading.value = false
    }
  }

  async function joinFamily(inviteCode: string): Promise<void> {
    const auth = useAuthStore()
    loading.value = true
    try {
      currentFamily.value = await familyApi.joinByInviteCode(inviteCode.trim().toUpperCase(), auth.userId)
      await fetchFamily()
    } finally {
      loading.value = false
    }
  }

  async function leaveFamily(): Promise<void> {
    const auth = useAuthStore()
    if (!currentFamily.value) return
    await familyApi.removeMember(currentFamily.value.id, auth.userId)
    currentFamily.value = null
    members.value = []
    sharedAssets.value = []
    maintenanceRecords.value = []
  }

  async function fetchMembers(familyId: string): Promise<void> {
    members.value = await familyApi.getMembers(familyId)
  }

  async function fetchSharedAssets(familyId: string): Promise<void> {
    sharedAssets.value = await familyApi.getSharedAssets(familyId)
  }

  async function fetchMaintenanceRecords(familyId: string): Promise<void> {
    maintenanceRecords.value = await maintenanceApi.list(familyId)
  }

  async function createMaintenanceRecord(data: { asset_id: string; description: string; record_date: string }): Promise<void> {
    const auth = useAuthStore()
    const record = await maintenanceApi.create({ ...data, user_id: auth.userId })
    maintenanceRecords.value.unshift(record)
  }

  async function deleteMaintenanceRecord(id: string): Promise<void> {
    await maintenanceApi.delete(id)
    maintenanceRecords.value = maintenanceRecords.value.filter(r => r.id !== id)
  }

  async function removeMember(userId: string): Promise<void> {
    if (!currentFamily.value) return
    await familyApi.removeMember(currentFamily.value.id, userId)
    members.value = members.value.filter(m => m.user_id !== userId)
  }

  return {
    currentFamily, members, sharedAssets, maintenanceRecords, loading,
    fetchFamily, createFamily, joinFamily, leaveFamily,
    fetchMaintenanceRecords, createMaintenanceRecord, deleteMaintenanceRecord, removeMember,
  }
})
