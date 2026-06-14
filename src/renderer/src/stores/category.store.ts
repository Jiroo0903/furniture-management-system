import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ProductCategory } from '../../preload/index.d'

export const useCategoryStore = defineStore('category', () => {
  const categories = ref<ProductCategory[]>([])
  const loading = ref(false)

  async function fetchCategories() {
    loading.value = true
    try {
      categories.value = await window.api.categoryList()
    } finally {
      loading.value = false
    }
  }

  async function createCategory(data: { name: string; description?: string; sort_order?: number }) {
    const cat = await window.api.categoryCreate(data)
    await fetchCategories()
    return cat
  }

  async function updateCategory(id: string, data: { name?: string; description?: string; sort_order?: number }) {
    const cat = await window.api.categoryUpdate(id, data)
    await fetchCategories()
    return cat
  }

  async function deleteCategory(id: string) {
    await window.api.categoryDelete(id)
    await fetchCategories()
  }

  function getCategoryName(id: string): string {
    const cat = categories.value.find((c) => c.id === id)
    return cat?.name || '无系列'
  }

  return {
    categories,
    loading,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategoryName
  }
})
