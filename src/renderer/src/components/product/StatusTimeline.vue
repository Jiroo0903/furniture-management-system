<template>
  <div class="status-timeline" v-loading="loading">
    <el-empty v-if="logs.length === 0" description="暂无状态变更记录" :image-size="80" />
    <el-timeline v-else>
      <el-timeline-item
        v-for="log in logs"
        :key="log.id"
        :timestamp="log.changed_at"
        placement="top"
      >
        <el-card shadow="never" class="log-card">
          <div class="log-header">
            <el-tag :type="log.from_status ? 'info' : 'success'" size="small">
              {{ getLabel(log.from_status) || '初始状态' }}
            </el-tag>
            <el-icon :size="16" class="mx-8"><Right /></el-icon>
            <el-tag type="primary" size="small">{{ getLabel(log.to_status) }}</el-tag>
          </div>
          <p v-if="log.notes" class="log-notes">{{ log.notes }}</p>
        </el-card>
      </el-timeline-item>
    </el-timeline>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import type { StatusLogEntry } from '../../../preload/index.d'

const props = defineProps<{ productId: string }>()

const logs = ref<StatusLogEntry[]>([])
const loading = ref(false)
const labels = ref<Record<string, string>>({})

function getLabel(status: string | null): string {
  if (!status) return ''
  return labels.value[status] || status
}

async function load() {
  loading.value = true
  try {
    logs.value = await window.api.productStatusLog(props.productId)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const items = await window.api.statusAllLabels()
  for (const item of items) { labels.value[item.value] = item.label }
  await load()
})

watch(() => props.productId, () => { load() })
</script>

<style lang="scss" scoped>
.status-timeline {
  padding: var(--space-sm) 0;
}

.log-card {
  .log-header {
    display: flex;
    align-items: center;
  }

  .log-notes {
    margin-top: var(--space-sm);
    font-size: var(--font-size-caption);
    color: var(--color-text-secondary);
  }
}
</style>
