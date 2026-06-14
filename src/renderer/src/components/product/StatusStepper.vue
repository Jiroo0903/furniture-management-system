<template>
  <div class="status-stepper">
    <div class="stepper-track">
      <div
        v-for="(s, idx) in allStatuses"
        :key="s.value"
        class="stepper-step"
        :class="{
          completed: idx < currentIdx,
          current: idx === currentIdx,
          future: idx > currentIdx
        }"
      >
        <div class="step-dot" :class="{ clickable: canTransitionTo(s.value) }" @click="handleChange(s)">
          <el-icon v-if="idx < currentIdx"><Check /></el-icon>
          <span v-else>{{ idx + 1 }}</span>
        </div>
        <div class="step-label">{{ s.label }}</div>
        <div v-if="idx < allStatuses.length - 1" class="step-line" :class="{ filled: idx < currentIdx }" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" title="变更产品状态" width="400px">
      <p>确定将状态从 <strong>{{ currentLabel }}</strong> 变更为 <strong>{{ targetLabel }}</strong>？</p>
      <el-input v-model="changeNote" placeholder="变更备注（可选）" type="textarea" :rows="2" class="mt-8" />
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmChange" :loading="changing">确认变更</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{ productId: string; currentStatus: string }>()
const emit = defineEmits<{ changed: [] }>()

interface StatusItem { value: string; label: string }
const allStatuses = ref<StatusItem[]>([])
const availableTransitions = ref<string[]>([])
const dialogVisible = ref(false)
const changeNote = ref('')
const targetStatus = ref('')
const changing = ref(false)

const currentIdx = computed(() => allStatuses.value.findIndex(s => s.value === props.currentStatus))
const currentLabel = computed(() => allStatuses.value.find(s => s.value === props.currentStatus)?.label || props.currentStatus)
const targetLabel = computed(() => allStatuses.value.find(s => s.value === targetStatus.value)?.label || targetStatus.value)

function canTransitionTo(status: string) {
  return availableTransitions.value.includes(status)
}

async function handleChange(s: StatusItem) {
  if (!canTransitionTo(s.value)) return
  targetStatus.value = s.value
  changeNote.value = ''
  dialogVisible.value = true
}

async function confirmChange() {
  changing.value = true
  try {
    await window.api.productChangeStatus(props.productId, targetStatus.value, changeNote.value || undefined)
    ElMessage.success('状态变更成功')
    dialogVisible.value = false
    emit('changed')
  } catch (error) {
    ElMessage.error((error as Error).message || '变更失败')
  } finally {
    changing.value = false
  }
}

onMounted(async () => {
  allStatuses.value = await window.api.statusAllLabels()
  availableTransitions.value = await window.api.productAvailableTransitions(props.currentStatus)
})
</script>

<style lang="scss" scoped>
.status-stepper {
  padding: 20px 0;
}

.stepper-track {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 0;
}

.stepper-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  flex: 1;
  min-width: 0;
}

.step-dot {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  border: 2px solid var(--color-border-default);
  background: var(--color-bg-elevated);
  color: var(--color-text-tertiary);
  transition: all var(--transition-normal);
  z-index: 1;
  flex-shrink: 0;

  &.clickable {
    cursor: pointer;
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);

    &:hover {
      background: var(--el-color-primary);
      color: var(--color-bg-elevated);
    }
  }
}

.step-dot.completed {
  background: var(--el-color-success);
  border-color: var(--el-color-success);
  color: var(--color-bg-elevated);
}

.step-dot.current {
  background: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: var(--color-bg-elevated);
}

.step-label {
  margin-top: var(--space-sm);
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  text-align: center;
  white-space: nowrap;

  .current & {
    color: var(--el-color-primary);
    font-weight: var(--font-weight-semibold);
  }

  .completed & {
    color: var(--el-color-success);
  }
}

.step-line {
  position: absolute;
  top: 16px;
  left: calc(50% + 20px);
  width: calc(100% - 40px);
  height: 2px;
  background: var(--color-border-default);
  z-index: 0;

  &.filled {
    background: var(--el-color-success);
  }
}
</style>
