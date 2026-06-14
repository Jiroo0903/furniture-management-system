import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Tag } from '../../preload/index.d'

export const useTagStore = defineStore('tag', () => {
  const tags = ref<Tag[]>([])
  const loading = ref(false)

  async function fetchTags(tagType?: string) {
    loading.value = true
    try {
      tags.value = await window.api.tagList(tagType)
    } finally {
      loading.value = false
    }
  }

  async function createTag(data: { tag_type: string; name: string; sort_order?: number }) {
    const tag = await window.api.tagCreate(data)
    await fetchTags()
    return tag
  }

  async function updateTag(id: string, data: { name?: string; sort_order?: number }) {
    const tag = await window.api.tagUpdate(id, data)
    await fetchTags()
    return tag
  }

  async function deleteTag(id: string) {
    await window.api.tagDelete(id)
    await fetchTags()
  }

  const materialTags = computed(() => tags.value.filter(t => t.tag_type === 'material'))
  const spaceTags = computed(() => tags.value.filter(t => t.tag_type === 'space'))
  const styleTags = computed(() => tags.value.filter(t => t.tag_type === 'style'))

  return { tags, loading, materialTags, spaceTags, styleTags, fetchTags, createTag, updateTag, deleteTag }
})
