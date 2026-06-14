<template>
  <div class="tag-selector">
    <div v-for="group in tagGroups" :key="group.type" class="tag-group">
      <div class="tag-group-label">{{ group.label }}</div>
      <div class="tag-chips">
        <el-tag
          v-for="tag in group.tags"
          :key="tag.id"
          :type="selectedIds.includes(tag.id) ? 'primary' : 'info'"
          :effect="selectedIds.includes(tag.id) ? 'dark' : 'plain'"
          :class="['tag-chip', { selected: selectedIds.includes(tag.id) }]"
          @click="toggleTag(tag.id)"
        >
          {{ tag.name }}
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useTagStore } from '../../stores/tag.store'

const props = defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const tagStore = useTagStore()
const selectedIds = ref<string[]>([...props.modelValue])

watch(() => props.modelValue, (val) => {
  selectedIds.value = [...val]
})

watch(selectedIds, (val) => {
  emit('update:modelValue', val)
}, { deep: true })

const tagGroups = computed(() => [
  { type: 'material', label: '材质', tags: tagStore.materialTags },
  { type: 'space', label: '功能空间', tags: tagStore.spaceTags },
  { type: 'style', label: '风格', tags: tagStore.styleTags },
])

function toggleTag(tagId: string) {
  const idx = selectedIds.value.indexOf(tagId)
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1)
  } else {
    selectedIds.value.push(tagId)
  }
}

onMounted(() => {
  if (tagStore.tags.length === 0) {
    tagStore.fetchTags()
  }
})
</script>

<style lang="scss" scoped>
.tag-selector {
  width: 100%;
}

.tag-group {
  margin-bottom: var(--space-sm);

  &:last-child {
    margin-bottom: 0;
  }
}

.tag-group-label {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-sm);
  font-weight: var(--font-weight-medium);
}

.tag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.tag-chip {
  cursor: pointer;
  user-select: none;
  transition: all var(--transition-fast);

  &:hover {
    transform: translateY(-1px);
  }
}
</style>
