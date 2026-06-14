import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Series } from '../../preload/index.d'

export const useSeriesStore = defineStore('series', () => {
  const series = ref<Series[]>([])
  const loading = ref(false)

  async function fetchSeries(categoryId?: string) {
    loading.value = true
    try {
      series.value = await window.api.seriesList(categoryId)
    } finally {
      loading.value = false
    }
  }

  async function createSeries(data: { category_id: string; name: string; description?: string; sort_order?: number }) {
    const s = await window.api.seriesCreate(data)
    await fetchSeries()
    return s
  }

  async function updateSeries(id: string, data: Record<string, unknown>) {
    const s = await window.api.seriesUpdate(id, data)
    await fetchSeries()
    return s
  }

  async function deleteSeries(id: string) {
    await window.api.seriesDelete(id)
    await fetchSeries()
  }

  return { series, loading, fetchSeries, createSeries, updateSeries, deleteSeries }
})
