import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Product } from '../../preload/index.d'

export const useProductStore = defineStore('product', () => {
  const products = ref<Product[]>([])
  const currentProduct = ref<Product | null>(null)
  const loading = ref(false)

  async function fetchProducts(filters?: { category_id?: string; status?: string }) {
    loading.value = true
    try {
      products.value = await window.api.productList(filters)
    } finally {
      loading.value = false
    }
  }

  async function fetchProductById(id: string) {
    loading.value = true
    try {
      currentProduct.value = await window.api.productGetById(id)
    } finally {
      loading.value = false
    }
  }

  async function createProduct(data: Record<string, unknown>) {
    const product = await window.api.productCreate(data)
    await fetchProducts()
    return product
  }

  async function updateProduct(id: string, data: Record<string, unknown>) {
    const product = await window.api.productUpdate(id, data)
    currentProduct.value = product
    await fetchProducts()
    return product
  }

  async function deleteProduct(id: string) {
    await window.api.productDelete(id)
    await fetchProducts()
  }

  async function searchProducts(query: string) {
    return window.api.productSearch(query)
  }

  return {
    products,
    currentProduct,
    loading,
    fetchProducts,
    fetchProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    searchProducts
  }
})
