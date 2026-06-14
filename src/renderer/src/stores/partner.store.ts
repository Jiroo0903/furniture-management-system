import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Customer, Supplier } from '../../preload/index.d'

export const useCustomerStore = defineStore('customer', () => {
  const customers = ref<Customer[]>([])
  const loading = ref(false)

  async function fetchCustomers() {
    loading.value = true
    try { customers.value = await window.api.customerList() }
    finally { loading.value = false }
  }

  async function createCustomer(data: Record<string, unknown>) {
    const c = await window.api.customerCreate(data)
    await fetchCustomers()
    return c
  }

  async function updateCustomer(id: string, data: Record<string, unknown>) {
    const c = await window.api.customerUpdate(id, data)
    await fetchCustomers()
    return c
  }

  async function deleteCustomer(id: string) {
    await window.api.customerDelete(id)
    customers.value = customers.value.filter(c => c.id !== id)
  }

  async function searchCustomers(query: string) {
    return window.api.customerSearch(query)
  }

  return { customers, loading, fetchCustomers, createCustomer, updateCustomer, deleteCustomer, searchCustomers }
})

export const useSupplierStore = defineStore('supplier', () => {
  const suppliers = ref<Supplier[]>([])
  const loading = ref(false)

  async function fetchSuppliers() {
    loading.value = true
    try { suppliers.value = await window.api.supplierList() }
    finally { loading.value = false }
  }

  async function createSupplier(data: Record<string, unknown>) {
    const s = await window.api.supplierCreate(data)
    await fetchSuppliers()
    return s
  }

  async function updateSupplier(id: string, data: Record<string, unknown>) {
    const s = await window.api.supplierUpdate(id, data)
    await fetchSuppliers()
    return s
  }

  async function deleteSupplier(id: string) {
    await window.api.supplierDelete(id)
    suppliers.value = suppliers.value.filter(s => s.id !== id)
  }

  return { suppliers, loading, fetchSuppliers, createSupplier, updateSupplier, deleteSupplier }
})
