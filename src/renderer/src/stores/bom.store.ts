import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { BomPanel, BomHardware, ProductColor, PackagingPlan, PackagingDetail } from '../../preload/index.d'

export const useBomStore = defineStore('bom', () => {
  const panels = ref<BomPanel[]>([])
  const hardware = ref<BomHardware[]>([])
  const colors = ref<ProductColor[]>([])
  const packagingPlans = ref<PackagingPlan[]>([])
  const packagingDetails = ref<Record<string, PackagingDetail[]>>({}) // planId -> details
  const loading = ref(false)

  async function fetchPanels(productId: string) {
    panels.value = await window.api.bomPanelList(productId)
  }

  async function createPanel(data: Record<string, unknown>) {
    const p = await window.api.bomPanelCreate(data)
    return p
  }

  async function updatePanel(id: string, data: Record<string, unknown>) {
    await window.api.bomPanelUpdate(id, data)
  }

  async function deletePanel(id: string) {
    await window.api.bomPanelDelete(id)
    panels.value = panels.value.filter(p => p.id !== id)
  }

  async function fetchHardware(productId: string) {
    hardware.value = await window.api.bomHardwareList(productId)
  }

  async function createHardware(data: Record<string, unknown>) {
    const h = await window.api.bomHardwareCreate(data)
    return h
  }

  async function updateHardware(id: string, data: Record<string, unknown>) {
    await window.api.bomHardwareUpdate(id, data)
  }

  async function deleteHardware(id: string) {
    await window.api.bomHardwareDelete(id)
    hardware.value = hardware.value.filter(h => h.id !== id)
  }

  async function fetchColors(productId: string) {
    colors.value = await window.api.productColorList(productId)
  }

  async function createColor(data: Record<string, unknown>) {
    const c = await window.api.productColorCreate(data)
    return c
  }

  async function updateColor(id: string, data: Record<string, unknown>) {
    await window.api.productColorUpdate(id, data)
  }

  async function deleteColor(id: string) {
    await window.api.productColorDelete(id)
    colors.value = colors.value.filter(c => c.id !== id)
  }

  async function fetchPackagingPlans(productId: string) {
    packagingPlans.value = await window.api.packagingPlanList(productId)
  }

  async function createPackagingPlan(data: Record<string, unknown>) {
    const p = await window.api.packagingPlanCreate(data)
    return p
  }

  async function updatePackagingPlan(id: string, data: Record<string, unknown>) {
    await window.api.packagingPlanUpdate(id, data)
  }

  async function deletePackagingPlan(id: string) {
    await window.api.packagingPlanDelete(id)
    packagingPlans.value = packagingPlans.value.filter(p => p.id !== id)
  }

  async function fetchPackagingDetails(planId: string) {
    const d = await window.api.packagingDetailList(planId)
    packagingDetails.value[planId] = d
    return d
  }

  async function addPackagingDetail(data: Record<string, unknown>) {
    const d = await window.api.packagingDetailCreate(data)
    const planId = d.plan_id as string
    if (packagingDetails.value[planId]) {
      packagingDetails.value[planId].push(d)
    }
    return d
  }

  async function updatePackagingDetail(id: string, data: Record<string, unknown>) {
    await window.api.packagingDetailUpdate(id, data)
  }

  async function deletePackagingDetail(id: string, planId: string) {
    await window.api.packagingDetailDelete(id)
    if (packagingDetails.value[planId]) {
      packagingDetails.value[planId] = packagingDetails.value[planId].filter(d => d.id !== id)
    }
  }

  async function fetchAll(productId: string) {
    loading.value = true
    try { await Promise.all([fetchPanels(productId), fetchHardware(productId), fetchColors(productId), fetchPackagingPlans(productId)]) }
    finally { loading.value = false }
  }

  return {
    panels, hardware, colors, packagingPlans, packagingDetails, loading,
    fetchPanels, createPanel, updatePanel, deletePanel,
    fetchHardware, createHardware, updateHardware, deleteHardware,
    fetchColors, createColor, updateColor, deleteColor,
    fetchPackagingPlans, createPackagingPlan, updatePackagingPlan, deletePackagingPlan,
    fetchPackagingDetails, addPackagingDetail, updatePackagingDetail, deletePackagingDetail,
    fetchAll
  }
})
