<template>
  <div class="customer-view">
    <div class="page-header">
      <el-button type="primary" @click="showDialog(null)">
        <el-icon><Plus /></el-icon>
        新增客户
      </el-button>
    </div>

    <el-card shadow="never">
      <div class="filter-bar">
        <el-input v-model="searchQuery" placeholder="搜索客户名称/编码/联系人" clearable class="filter-search"
          @input="onSearch" @clear="customerStore.fetchCustomers()">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>

      <el-table :data="displayCustomers" v-loading="customerStore.loading" stripe
        empty-text="暂无客户，请点击「新增客户」创建">
        <el-table-column prop="customer_code" label="客户编码" width="140" sortable />
        <el-table-column prop="customer_name" label="客户名称" min-width="180" />
        <el-table-column prop="contact_person" label="联系人" width="100" />
        <el-table-column prop="phone" label="电话" width="130" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag size="small" v-if="row.customer_type">{{ typeMap[row.customer_type] || row.customer_type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="payment_terms" label="结算方式" width="100" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showDialog(row)">编辑</el-button>
            <el-popconfirm title="确定删除该客户？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editTarget ? '编辑客户' : '新增客户'" width="500px">
      <el-form ref="dialogFormRef" :model="dialogForm" :rules="dialogRules" label-width="80px">
        <el-form-item label="客户编码" prop="customer_code">
          <el-input v-model="dialogForm.customer_code" placeholder="例如：CUS-001" />
        </el-form-item>
        <el-form-item label="客户名称" prop="customer_name">
          <el-input v-model="dialogForm.customer_name" placeholder="客户公司/个人名称" />
        </el-form-item>
        <el-form-item label="联系人">
          <el-input v-model="dialogForm.contact_person" />
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="dialogForm.phone" />
        </el-form-item>
        <el-form-item label="地址">
          <el-input v-model="dialogForm.address" />
        </el-form-item>
        <el-form-item label="客户类型">
          <el-select v-model="dialogForm.customer_type" clearable>
            <el-option label="经销商" value="dealer" />
            <el-option label="零售" value="retail" />
            <el-option label="工程" value="project" />
            <el-option label="外贸" value="export" />
          </el-select>
        </el-form-item>
        <el-form-item label="结算方式">
          <el-select v-model="dialogForm.payment_terms" clearable>
            <el-option label="现结" value="现结" />
            <el-option label="月结30天" value="月结30天" />
            <el-option label="月结60天" value="月结60天" />
            <el-option label="预付款" value="预付款" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="dialogForm.notes" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">
          {{ editTarget ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useCustomerStore } from '../stores/partner.store'
import type { Customer } from '../../preload/index.d'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const customerStore = useCustomerStore()

const dialogVisible = ref(false)
const dialogFormRef = ref<FormInstance>()
const saving = ref(false)
const editTarget = ref<Customer | null>(null)
const searchQuery = ref('')
const searchResults = ref<Customer[] | null>(null)

const typeMap: Record<string, string> = {
  dealer: '经销商', retail: '零售', project: '工程', export: '外贸'
}

const dialogForm = reactive({
  customer_code: '', customer_name: '', contact_person: '', phone: '',
  address: '', customer_type: '', payment_terms: '', notes: ''
})

const dialogRules: FormRules = {
  customer_code: [{ required: true, message: '请输入客户编码', trigger: 'blur' }],
  customer_name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }]
}

const displayCustomers = computed(() => searchResults.value ?? customerStore.customers)

function showDialog(c: Customer | null) {
  editTarget.value = c
  if (c) {
    dialogForm.customer_code = c.customer_code; dialogForm.customer_name = c.customer_name
    dialogForm.contact_person = c.contact_person || ''; dialogForm.phone = c.phone || ''
    dialogForm.address = c.address || ''; dialogForm.customer_type = c.customer_type || ''
    dialogForm.payment_terms = c.payment_terms || ''; dialogForm.notes = c.notes || ''
  } else {
    Object.assign(dialogForm, { customer_code: '', customer_name: '', contact_person: '', phone: '',
      address: '', customer_type: '', payment_terms: '', notes: '' })
  }
  dialogVisible.value = true
}

async function handleSave() {
  if (!dialogFormRef.value) return
  await dialogFormRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      if (editTarget.value) {
        await customerStore.updateCustomer(editTarget.value.id, { ...dialogForm })
        ElMessage.success('客户更新成功')
      } else {
        await customerStore.createCustomer({ ...dialogForm })
        ElMessage.success('客户创建成功')
      }
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error((error as Error).message || '操作失败')
    } finally { saving.value = false }
  })
}

async function handleDelete(id: string) {
  try { await customerStore.deleteCustomer(id); ElMessage.success('客户已删除') }
  catch (error) { ElMessage.error((error as Error).message || '删除失败') }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    if (searchQuery.value.trim()) {
      searchResults.value = await customerStore.searchCustomers(searchQuery.value.trim())
    } else { searchResults.value = null }
  }, 300)
}

onMounted(() => { customerStore.fetchCustomers() })
</script>

<style lang="scss" scoped>
.page-header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: var(--space-md); }
.filter-bar { margin-bottom: var(--space-md); }
.filter-search { max-width: 320px; }
</style>
