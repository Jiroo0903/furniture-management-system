<template>
  <div class="statusbar">
    <div class="statusbar-left">
      <span class="statusbar-item" v-if="currentUser">
        <el-icon :size="12"><UserFilled /></el-icon>
        {{ currentUser.display_name }}
      </span>
    </div>
    <div class="statusbar-right">
      <span class="statusbar-item">v1.0.0</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { User } from '../../../preload/index.d'

const currentUser = ref<User | null>(null)

onMounted(async () => {
  try {
    currentUser.value = await window.api.userGetCurrent()
  } catch {
    // Silently fail
  }
})
</script>

<style lang="scss" scoped>
.statusbar {
  height: var(--statusbar-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-md);
  background: var(--color-bg-muted);
  border-top: 1px solid var(--color-border-subtle);
  flex-shrink: 0;
  user-select: none;
}

.statusbar-left,
.statusbar-right {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.statusbar-item {
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
}
</style>
