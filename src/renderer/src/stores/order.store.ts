import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SalesOrder, SalesOrderItem, DeliveryOrder, PurchaseOrder, PurchaseOrderItem, SupplierPrice, FinanceDashboard } from '../../preload/index.d'

export const useSalesOrderStore = defineStore('salesOrder', () => {
  const orders = ref<SalesOrder[]>([])
  const loading = ref(false)

  async function fetchOrders() {
    loading.value = true
    try { orders.value = await window.api.salesOrderList() }
    finally { loading.value = false }
  }

  async function createOrder(data: Record<string, unknown>) {
    const o = await window.api.salesOrderCreate(data)
    await fetchOrders()
    return o
  }

  async function deleteOrder(id: string) {
    await window.api.salesOrderDelete(id)
    orders.value = orders.value.filter(o => o.id !== id)
  }

  async function updateStatus(id: string, status: string) {
    await window.api.salesOrderUpdateStatus(id, status)
    await fetchOrders()
  }

  async function getItems(orderId: string): Promise<SalesOrderItem[]> {
    return window.api.salesOrderGetItems(orderId)
  }

  async function addItem(data: Record<string, unknown>) {
    const item = await window.api.salesOrderAddItem(data)
    return item
  }

  async function updateItem(id: string, data: Record<string, unknown>) {
    await window.api.salesOrderUpdateItem(id, data)
  }

  async function removeItem(id: string) {
    await window.api.salesOrderRemoveItem(id)
  }

  return { orders, loading, fetchOrders, createOrder, deleteOrder, updateStatus, getItems, addItem, updateItem, removeItem }
})

export const useDeliveryStore = defineStore('delivery', () => {
  const deliveries = ref<DeliveryOrder[]>([])

  async function fetchDeliveries() {
    deliveries.value = await window.api.deliveryList()
  }

  async function createDelivery(data: Record<string, unknown>) {
    const d = await window.api.deliveryCreate(data)
    await fetchDeliveries()
    return d
  }

  async function updateStatus(id: string, status: string) {
    await window.api.deliveryUpdateStatus(id, status)
    await fetchDeliveries()
  }

  async function getBySalesOrder(orderId: string): Promise<DeliveryOrder[]> {
    return window.api.deliveryGetBySalesOrder(orderId)
  }

  async function getItems(deliveryId: string) {
    return window.api.deliveryGetItems(deliveryId)
  }

  async function addItem(data: Record<string, unknown>) {
    return window.api.deliveryAddItem(data)
  }

  return { deliveries, fetchDeliveries, createDelivery, updateStatus, getBySalesOrder, getItems, addItem }
})

export const usePurchaseOrderStore = defineStore('purchaseOrder', () => {
  const orders = ref<PurchaseOrder[]>([])
  const loading = ref(false)

  async function fetchOrders() {
    loading.value = true
    try { orders.value = await window.api.purchaseOrderList() }
    finally { loading.value = false }
  }

  async function createOrder(data: Record<string, unknown>) {
    const o = await window.api.purchaseOrderCreate(data)
    await fetchOrders()
    return o
  }

  async function deleteOrder(id: string) {
    await window.api.purchaseOrderDelete(id)
    orders.value = orders.value.filter(o => o.id !== id)
  }

  async function updateStatus(id: string, status: string) {
    await window.api.purchaseOrderUpdateStatus(id, status)
    await fetchOrders()
  }

  async function getItems(orderId: string): Promise<PurchaseOrderItem[]> {
    return window.api.purchaseOrderGetItems(orderId)
  }

  async function addItem(data: Record<string, unknown>) {
    const item = await window.api.purchaseOrderAddItem(data)
    return item
  }

  async function removeItem(id: string) {
    await window.api.purchaseOrderRemoveItem(id)
  }

  async function receiveItem(id: string, qty: number) {
    await window.api.purchaseOrderReceiveItem(id, qty)
  }

  return { orders, loading, fetchOrders, createOrder, deleteOrder, updateStatus, getItems, addItem, removeItem, receiveItem }
})

export const useFinanceStore = defineStore('finance', () => {
  const receivables = ref<Record<string, unknown>[]>([])
  const payables = ref<Record<string, unknown>[]>([])
  const payments = ref<Record<string, unknown>[]>([])
  const expenses = ref<Record<string, unknown>[]>([])
  const dashboard = ref<FinanceDashboard | null>(null)
  const loading = ref(false)

  async function fetchReceivables() {
    receivables.value = await window.api.financeReceivableList()
  }

  async function createReceivable(data: Record<string, unknown>) {
    await window.api.financeReceivableCreate(data)
    await fetchReceivables()
  }

  async function fetchPayables() {
    payables.value = await window.api.financePayableList()
  }

  async function createPayable(data: Record<string, unknown>) {
    await window.api.financePayableCreate(data)
    await fetchPayables()
  }

  async function fetchPayments() {
    payments.value = await window.api.financePaymentList()
  }

  async function createPayment(data: Record<string, unknown>) {
    const p = await window.api.financePaymentCreate(data)
    await Promise.all([fetchPayments(), fetchReceivables(), fetchPayables(), fetchDashboard()])
    return p
  }

  async function fetchExpenses() {
    expenses.value = await window.api.financeExpenseList()
  }

  async function createExpense(data: Record<string, unknown>) {
    const e = await window.api.financeExpenseCreate(data)
    await fetchExpenses()
    return e
  }

  async function updateExpense(id: string, data: Record<string, unknown>) {
    await window.api.financeExpenseUpdate(id, data)
    await fetchExpenses()
  }

  async function deleteExpense(id: string) {
    await window.api.financeExpenseDelete(id)
    expenses.value = expenses.value.filter(e => e.id !== id)
  }

  async function fetchDashboard() {
    dashboard.value = await window.api.financeDashboard()
  }

  async function fetchAll() {
    loading.value = true
    try { await Promise.all([fetchReceivables(), fetchPayables(), fetchPayments(), fetchExpenses(), fetchDashboard()]) }
    finally { loading.value = false }
  }

  return {
    receivables, payables, payments, expenses, dashboard, loading,
    fetchReceivables, createReceivable, fetchPayables, createPayable,
    fetchPayments, createPayment, fetchExpenses, createExpense, updateExpense, deleteExpense,
    fetchDashboard, fetchAll
  }
})
