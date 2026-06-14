<template>
  <div class="user-switcher">
    <el-dropdown v-if="currentUser" trigger="click" @command="handleSwitch">
      <span class="user-badge">
        <el-icon :size="16"><UserFilled /></el-icon>
        <span class="user-name">{{ currentUser.display_name }}</span>
        <el-tag size="small" :type="roleTagType(currentUser.role)">{{ roleLabel(currentUser.role) }}</el-tag>
      </span>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="u in users"
            :key="u.id"
            :command="u.id"
            :class="{ active: u.id === currentUser.id }"
          >
            {{ u.display_name }}
            <el-tag size="small" :type="roleTagType(u.role)" class="ml-8">{{ roleLabel(u.role) }}</el-tag>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { usePermission } from '../../composables/usePermission'
import type { User } from '../../../preload/index.d'

const { currentUser, loadCurrentUser, switchUser } = usePermission()
const users = ref<User[]>([])

function roleLabel(role: string): string {
  const map: Record<string, string> = {
    admin: '管理员', designer: '设计师',
    sales_manager: '销售经理', salesperson: '销售员',
    purchaser: '采购员', production_supervisor: '生产主管',
    warehouse_admin: '仓管员', accountant: '财务'
  }
  return map[role] || role
}

function roleTagType(role: string): string {
  const map: Record<string, string> = {
    admin: 'danger', designer: 'primary',
    sales_manager: 'success', salesperson: '',
    purchaser: 'warning', production_supervisor: 'warning',
    warehouse_admin: 'success', accountant: 'info'
  }
  return map[role] || 'info'
}

async function handleSwitch(userId: string) {
  await switchUser(userId)
}

onMounted(async () => {
  users.value = await window.api.userList()
  await loadCurrentUser()
})
</script>

<style lang="scss" scoped>
.user-switcher {
  cursor: pointer;
}

.user-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-md);
  color: var(--color-text-sidebar);
  font-size: var(--font-size-caption);
  transition: background var(--transition-fast);

  &:hover {
    background: var(--color-bg-muted);
  }
}

.active {
  font-weight: var(--font-weight-semibold);
}
</style>
