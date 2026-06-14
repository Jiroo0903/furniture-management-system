<template>
  <div class="devlog-panel">
    <!-- Toolbar -->
    <div class="devlog-toolbar">
      <div class="toolbar-left">
        <el-select v-model="filterLogType" placeholder="日志类型" clearable size="small" style="width: 140px" @change="loadLogs">
          <el-option label="全部" value="" />
          <el-option label="常规" value="general" />
          <el-option label="里程碑" value="milestone" />
          <el-option label="问题" value="issue" />
          <el-option label="决策" value="decision" />
        </el-select>
        <el-date-picker
          v-model="filterDateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          size="small"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          @change="loadLogs"
          style="width: 260px"
        />
      </div>
      <el-button type="primary" size="small" @click="showLogDialog(null)">
        <el-icon><Plus /></el-icon> 添加日志
      </el-button>
    </div>

    <!-- Timeline -->
    <el-timeline v-if="logs.length > 0" class="devlog-timeline">
      <el-timeline-item
        v-for="log in logs"
        :key="log.id"
        :timestamp="log.log_date"
        placement="top"
        :color="logTypeColor(log.log_type)"
        :icon="logTypeIcon(log.log_type)"
        size="large"
      >
        <el-card shadow="hover" class="log-card">
          <div class="log-header">
            <h4 class="log-title">{{ log.title }}</h4>
            <el-tag :type="logTypeTag(log.log_type)" size="small">
              {{ logTypeLabel(log.log_type) }}
            </el-tag>
          </div>
          <div v-if="log.content" class="log-content" v-html="renderMarkdown(log.content)"></div>
          <div class="log-actions">
            <el-button text size="small" @click="showLogDialog(log)">编辑</el-button>
            <el-popconfirm title="确定删除？" @confirm="handleDeleteLog(log.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </div>
        </el-card>
      </el-timeline-item>
    </el-timeline>

    <el-empty v-else description="暂无开发日志" />

    <!-- Log Form Dialog -->
    <el-dialog v-model="logDialogVisible" :title="editLog ? '编辑日志' : '添加日志'" width="620px" top="5vh">
      <el-form :model="logForm" label-width="80px">
        <el-form-item label="日期" required>
          <el-date-picker v-model="logForm.log_date" type="date" placeholder="选择日期"
            format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="标题" required>
          <el-input v-model="logForm.title" placeholder="日志标题" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="logForm.log_type" style="width: 100%">
            <el-option label="常规" value="general" />
            <el-option label="里程碑" value="milestone" />
            <el-option label="问题" value="issue" />
            <el-option label="决策" value="decision" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="logForm.content" type="textarea" :rows="8"
            placeholder="日志内容（支持 Markdown 格式）" />
          <div class="form-tip">支持 Markdown 格式</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="logDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveLog" :loading="savingLog">
          {{ editLog ? '保存' : '添加' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import type { DevLogEntry } from '../../../preload/index.d'
import { ElMessage } from 'element-plus'
import { marked } from 'marked'

const props = defineProps<{
  productId: string
}>()

const logs = ref<DevLogEntry[]>([])
const filterLogType = ref('')
const filterDateRange = ref<[string, string] | null>(null)

const logDialogVisible = ref(false)
const editLog = ref<DevLogEntry | null>(null)
const savingLog = ref(false)
const logForm = ref({
  log_date: new Date().toISOString().slice(0, 10),
  title: '',
  content: '',
  log_type: 'general' as string
})

function logTypeColor(type: string): string {
  const colors: Record<string, string> = {
    general: '#409eff',
    milestone: '#67c23a',
    issue: '#f56c6c',
    decision: '#e6a23c'
  }
  return colors[type] || '#409eff'
}

function logTypeTag(type: string): string {
  const tags: Record<string, string> = {
    general: '',
    milestone: 'success',
    issue: 'danger',
    decision: 'warning'
  }
  return tags[type] || ''
}

function logTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    general: '常规',
    milestone: '里程碑',
    issue: '问题',
    decision: '决策'
  }
  return labels[type] || type
}

function logTypeIcon(type: string) {
  // Returns icon component name string (simplified)
  return undefined
}

function renderMarkdown(text: string): string {
  if (!text) return ''
  try {
    return marked.parse(text) as string
  } catch {
    return text
  }
}

async function loadLogs() {
  if (!props.productId) return

  const filters: Record<string, unknown> = {}
  if (filterLogType.value) filters.log_type = filterLogType.value
  if (filterDateRange.value) {
    filters.date_from = filterDateRange.value[0]
    filters.date_to = filterDateRange.value[1]
  }

  logs.value = await window.api.devLogListByProduct(props.productId, filters)
}

function showLogDialog(log: DevLogEntry | null) {
  editLog.value = log
  if (log) {
    logForm.value = {
      log_date: log.log_date,
      title: log.title,
      content: log.content,
      log_type: log.log_type
    }
  } else {
    logForm.value = {
      log_date: new Date().toISOString().slice(0, 10),
      title: '',
      content: '',
      log_type: 'general'
    }
  }
  logDialogVisible.value = true
}

async function handleSaveLog() {
  if (!logForm.value.title.trim()) {
    ElMessage.warning('请输入标题')
    return
  }
  if (!logForm.value.log_date) {
    ElMessage.warning('请选择日期')
    return
  }

  savingLog.value = true
  try {
    if (editLog.value) {
      await window.api.devLogUpdate(editLog.value.id, { ...logForm.value })
      ElMessage.success('日志已更新')
    } else {
      await window.api.devLogCreate({
        product_id: props.productId,
        ...logForm.value
      })
      ElMessage.success('日志已添加')
    }
    logDialogVisible.value = false
    await loadLogs()
  } catch (error) {
    ElMessage.error((error as Error).message || '操作失败')
  } finally {
    savingLog.value = false
  }
}

async function handleDeleteLog(id: string) {
  try {
    await window.api.devLogDelete(id)
    logs.value = logs.value.filter((l) => l.id !== id)
    ElMessage.success('日志已删除')
  } catch (error) {
    ElMessage.error((error as Error).message || '删除失败')
  }
}

watch(() => props.productId, () => {
  if (props.productId) loadLogs()
})

onMounted(() => {
  if (props.productId) loadLogs()
})
</script>

<style lang="scss" scoped>
.devlog-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);

  .toolbar-left {
    display: flex;
    gap: var(--space-sm);
  }
}

.devlog-timeline {
  padding-left: var(--space-sm);
}

.log-card {
  .log-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: var(--space-sm);
  }

  .log-title {
    font-size: var(--font-size-h2);
    font-weight: var(--font-weight-semibold);
  }

  .log-content {
    color: var(--color-text-secondary);
    font-size: var(--font-size-body);
    line-height: 1.7;

    :deep(p) {
      margin-bottom: var(--space-sm);
    }

    :deep(h1), :deep(h2), :deep(h3) {
      margin: var(--space-sm) 0 var(--space-sm);
    }

    :deep(code) {
      background-color: var(--color-bg-muted);
      padding: 2px var(--space-sm);
      border-radius: var(--radius-sm);
      font-size: var(--font-size-caption);
    }
  }

  .log-actions {
    margin-top: var(--space-sm);
    padding-top: var(--space-sm);
    border-top: 1px solid var(--color-border-subtle);
  }
}

.form-tip {
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  margin-top: var(--space-xs);
}
</style>
