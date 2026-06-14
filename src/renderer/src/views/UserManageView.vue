<template>
  <div class="user-view">
    <div class="page-header">
      <h2>用户管理</h2>
    </div>

    <el-card shadow="never">
      <div class="filter-bar">
        <el-button type="primary" size="small" @click="showUserDialog(null)">
          <el-icon><Plus /></el-icon> 新增用户
        </el-button>
        <span class="current-user">当前用户：{{ currentUser?.display_name || '未登录' }}</span>
      </div>

      <el-table :data="users" stripe empty-text="暂无用户" v-loading="loading">
        <el-table-column prop="username" label="用户名" width="130" />
        <el-table-column prop="display_name" label="显示名称" width="130" />
        <el-table-column label="角色" width="140">
          <template #default="{ row }">
            <el-tag size="small" :type="roleTagType(row.role)">{{ roleLabel(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag size="small" :type="row.is_active ? 'success' : 'info'">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showUserDialog(row)">编辑</el-button>
            <el-button text size="small" @click="switchUser(row.id)" :disabled="currentUser?.id === row.id">
              切换
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- User Dialog -->
    <el-dialog v-model="dialogVisible" :title="editUser ? '编辑用户' : '新增用户'" width="420px">
      <el-form ref="dialogFormRef" :model="dialogForm" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="dialogForm.username" />
        </el-form-item>
        <el-form-item label="显示名称">
          <el-input v-model="dialogForm.display_name" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="dialogForm.role">
            <el-option label="管理员" value="admin" />
            <el-option label="设计师" value="designer" />
            <el-option label="销售经理" value="sales_manager" />
            <el-option label="销售员" value="salesperson" />
            <el-option label="采购员" value="purchaser" />
            <el-option label="生产主管" value="production_supervisor" />
            <el-option label="仓库管理员" value="warehouse_admin" />
            <el-option label="会计" value="accountant" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="isActive" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">{{ editUser ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import type { User } from '../../preload/index.d'
import { ElMessage } from 'element-plus'

const users = ref<User[]>([])
const currentUser = ref<User | null>(null)
const loading = ref(false)
const dialogVisible = ref(false)
const editUser = ref<User | null>(null)
const saving = ref(false)
const isActive = ref(true)

const dialogForm = reactive({ username: '', display_name: '', role: '' as string })

const roleLabels: Record<string, string> = {
  admin: '管理员', designer: '设计师', sales_manager: '销售经理', salesperson: '销售员',
  purchaser: '采购员', production_supervisor: '生产主管', warehouse_admin: '仓库管理员', accountant: '会计'
}
const roleTagColors: Record<string, string> = {
  admin: 'danger', designer: '', sales_manager: 'warning', salesperson: 'warning',
  purchaser: '', production_supervisor: '', warehouse_admin: 'success', accountant: 'info'
}

function roleLabel(r: string) { return roleLabels[r] || r }
function roleTagType(r: string) { return roleTagColors[r] || 'info' }

function showUserDialog(u: User | null) {
  editUser.value = u
  if (u) {
    dialogForm.username = u.username; dialogForm.display_name = u.display_name; dialogForm.role = u.role
    isActive.value = !!u.is_active
  } else {
    dialogForm.username = ''; dialogForm.display_name = ''; dialogForm.role = 'designer'
    isActive.value = true
  }
  dialogVisible.value = true
}

async function handleSave() {
  saving.value = true
  try {
    // Note: user create/update APIs may not exist; this is a management view placeholder
    ElMessage.info('用户管理API待完善')
    dialogVisible.value = false
    await loadUsers()
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { saving.value = false }
}

async function switchUser(userId: string) {
  try {
    await window.api.userSwitch(userId)
    currentUser.value = await window.api.userGetCurrent()
    ElMessage.success('用户已切换')
  } catch (e) { ElMessage.error((e as Error).message || '切换失败') }
}

async function loadUsers() {
  loading.value = true
  try {
    users.value = await window.api.userList()
    currentUser.value = await window.api.userGetCurrent()
  } catch { /* silently handle */ }
  finally { loading.value = false }
}

onMounted(() => { loadUsers() })
</script>

<style lang="scss" scoped>
.page-header { margin-bottom: var(--space-md); }
.page-header h2 { font-size: var(--font-size-h1); font-weight: var(--font-weight-semibold); margin: 0; }
.filter-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-md); }
.current-user { font-size: var(--font-size-body); color: var(--color-text-secondary); }
</style>
