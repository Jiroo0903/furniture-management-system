<template>
  <div class="devlog-view">
    <el-card shadow="never">
      <!-- Product selector -->
      <div class="log-filter-bar">
        <el-select v-model="selectedProductId" placeholder="选择产品" clearable filterable
          style="width: 300px" @change="loadLogs">
          <el-option
            v-for="p in products"
            :key="p.id"
            :label="`${p.product_code} - ${p.product_name}`"
            :value="p.id"
          />
        </el-select>
        <el-select v-model="filterLogType" placeholder="日志类型" clearable style="width: 140px" @change="loadLogs">
          <el-option label="常规" value="general" />
          <el-option label="里程碑" value="milestone" />
          <el-option label="问题" value="issue" />
          <el-option label="决策" value="decision" />
        </el-select>
      </div>

      <el-timeline v-if="allLogs.length > 0" class="mt-16">
        <el-timeline-item
          v-for="log in allLogs"
          :key="log.id"
          :timestamp="log.log_date"
          placement="top"
          :color="getLogColor(log.log_type)"
          size="large"
        >
          <el-card shadow="hover">
            <div class="log-entry-header">
              <div>
                <h4>{{ log.title }}</h4>
                <el-tag size="small" type="info" class="ml-8">
                  {{ getProductName(log.product_id) }}
                </el-tag>
              </div>
              <el-tag :type="getLogTag(log.log_type)" size="small">
                {{ getLogLabel(log.log_type) }}
              </el-tag>
            </div>
            <div v-if="log.content" class="log-content mt-16" v-text="log.content.slice(0, 200)"></div>
          </el-card>
        </el-timeline-item>
      </el-timeline>

      <el-empty v-else description="请选择产品查看开发日志" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { Product, DevLogEntry } from '../../preload/index.d'

const products = ref<Product[]>([])
const allLogs = ref<DevLogEntry[]>([])
const selectedProductId = ref('')
const filterLogType = ref('')

function getProductName(id: string): string {
  return products.value.find((p) => p.id === id)?.product_name || ''
}

function getLogColor(type: string): string {
  const m: Record<string, string> = { general: '#409eff', milestone: '#67c23a', issue: '#f56c6c', decision: '#e6a23c' }
  return m[type] || '#409eff'
}

function getLogTag(type: string): string {
  const m: Record<string, string> = { general: '', milestone: 'success', issue: 'danger', decision: 'warning' }
  return m[type] || ''
}

function getLogLabel(type: string): string {
  const m: Record<string, string> = { general: '常规', milestone: '里程碑', issue: '问题', decision: '决策' }
  return m[type] || type
}

async function loadLogs() {
  if (!selectedProductId.value) {
    allLogs.value = []
    return
  }

  const filters: Record<string, unknown> = {}
  if (filterLogType.value) filters.log_type = filterLogType.value

  allLogs.value = await window.api.devLogListByProduct(selectedProductId.value, filters)
}

onMounted(async () => {
  products.value = await window.api.productList()
})
</script>

<style lang="scss" scoped>
.log-filter-bar {
  display: flex;
  gap: var(--space-sm);
}

.log-entry-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;

  h4 {
    display: inline;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-semibold);
  }
}

.log-content {
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: 1.6;
}
</style>
