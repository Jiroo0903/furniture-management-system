import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { InventoryFinished, InventoryPanel, InventoryHardware, Warehouse, InventoryAlerts } from '../../preload/index.d'

export const useInventoryStore = defineStore('inventory', () => {
  const finishedGoods = ref<InventoryFinished[]>([])
  const panels = ref<InventoryPanel[]>([])
  const hardware = ref<InventoryHardware[]>([])
  const warehouses = ref<Warehouse[]>([])
  const alerts = ref<InventoryAlerts | null>(null)
  const loading = ref(false)

  async function fetchFinished(warehouseId?: string) {
    finishedGoods.value = await window.api.inventoryFinishedList(warehouseId)
  }

  async function fetchPanels(warehouseId?: string) {
    panels.value = await window.api.inventoryPanelList(warehouseId)
  }

  async function fetchHardware(warehouseId?: string) {
    hardware.value = await window.api.inventoryHardwareList(warehouseId)
  }

  async function fetchAll() {
    loading.value = true
    try { await Promise.all([fetchFinished(), fetchPanels(), fetchHardware(), fetchAlerts()]) }
    finally { loading.value = false }
  }

  async function fetchAlerts() {
    alerts.value = await window.api.inventoryAlerts()
  }

  async function fetchWarehouses(type?: string) {
    warehouses.value = await window.api.warehouseList(type)
  }

  async function createWarehouse(data: Record<string, unknown>) {
    await window.api.warehouseCreate(data)
    await fetchWarehouses()
  }

  async function deleteWarehouse(id: string) {
    await window.api.warehouseDelete(id)
    await fetchWarehouses()
  }

  async function stockIn(data: Record<string, unknown>) {
    await window.api.stockIn(data)
    await fetchAll()
  }

  async function stockOut(data: Record<string, unknown>) {
    await window.api.stockOut(data)
    await fetchAll()
  }

  return {
    finishedGoods, panels, hardware, warehouses, alerts, loading,
    fetchFinished, fetchPanels, fetchHardware, fetchAll, fetchAlerts,
    fetchWarehouses, createWarehouse, deleteWarehouse, stockIn, stockOut
  }
})
