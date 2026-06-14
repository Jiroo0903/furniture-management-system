<template>
  <div class="supplier-view">
    <div class="page-header">
      <el-button type="primary" @click="showDialog(null)">
        <el-icon><Plus /></el-icon>
        新增供应商
      </el-button>
    </div>

    <el-card shadow="never">
      <div class="filter-bar">
        <el-input v-model="searchQuery" placeholder="搜索供应商名称/编码/联系人" clearable class="filter-search"
          @input="onSearch" @clear="supplierStore.fetchSuppliers()">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-select v-model="filterType" placeholder="供应商类型" clearable style="width: 140px"
          @change="loadFiltered">
          <el-option label="板材" value="panel" />
          <el-option label="五金" value="hardware" />
          <el-option label="包装" value="packaging" />
          <el-option label="物流" value="logistics" />
          <el-option label="其他" value="other" />
        </el-select>
      </div>

      <el-table :data="displaySuppliers" v-loading="supplierStore.loading" stripe
        empty-text="暂无供应商，请点击「新增供应商」创建">
        <el-table-column prop="supplier_code" label="供应商编码" width="140" sortable />
        <el-table-column prop="supplier_name" label="供应商名称" min-width="180" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag size="small" v-if="row.supplier_type">{{ typeMap[row.supplier_type] || row.supplier_type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="contact_person" label="联系人" width="100" />
        <el-table-column prop="phone" label="电话" width="130" />
        <el-table-column prop="payment_terms" label="结算方式" width="100" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showDialog(row)">编辑</el-button>
            <el-popconfirm title="确定删除该供应商？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editTarget ? '编辑供应商' : '新增供应商'" width="500px">
      <el-form ref="dialogFormRef" :model="dialogForm" :rules="dialogRules" label-width="80px">
        <el-form-item label="供应商编码" prop="supplier_code">
          <el-input v-model="dialogForm.supplier_code" placeholder="例如：SUP-001" />
        </el-form-item>
        <el-form-item label="供应商名称" prop="supplier_name">
          <el-input v-model="dialogForm.supplier_name" placeholder="供应商公司名称" />
        </el-form-item>
        <el-form-item label="供应商类型">
          <el-select v-model="dialogForm.supplier_type" clearable>
            <el-option label="板材" value="panel" />
            <el-option label="五金" value="hardware" />
            <el-option label="包装" value="packaging" />
            <el-option label="物流" value="logistics" />
            <el-option label="其他" value="other" />
          </el-select>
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
        <el-form-item label="结算方式">
          <el-input v-model="dialogForm.payment_terms" placeholder="例如：月结30天" />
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
import { useSupplierStore } from '../stores/partner.store'
import type { Supplier } from '../../preload/index.d'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const supplierStore = useSupplierStore()

const dialogVisible = ref(false)
const dialogFormRef = ref<FormInstance>()
const saving = ref(false)
const editTarget = ref<Supplier | null>(null)
const searchQuery = ref('')
const filterType = ref('')
const searchResults = ref<Supplier[] | null>(null)

const typeMap: Record<string, string> = {
  panel: '板材', hardware: '五金', packaging: '包装', logistics: '物流', other: '其他'
}

const dialogForm = reactive({
  supplier_code: '', supplier_name: '', supplier_type: '', contact_person: '',
  phone: '', address: '', payment_terms: '', notes: ''
})

const dialogRules: FormRules = {
  supplier_code: [{ required: true, message: '请输入供应商编码', trigger: 'blur' }],
  supplier_name: [{ required: true, message: '请输入供应商名称', trigger: 'blur' }]
}

const displaySuppliers = computed(() => {
  let list = searchResults.value ?? supplierStore.suppliers
  if (filterType.value) list = list.filter(s => s.supplier_type === filterType.value)
  return list
})

function showDialog(s: Supplier | null) {
  editTarget.value = s
  if (s) {
    dialogForm.supplier_code = s.supplier_code; dialogForm.supplier_name = s.supplier_name
    dialogForm.supplier_type = s.supplier_type || ''; dialogForm.contact_person = s.contact_person || ''
    dialogForm.phone = s.phone || ''; dialogForm.address = s.address || ''
    dialogForm.payment_terms = s.payment_terms || ''; dialogForm.notes = s.notes || ''
  } else {
    Object.assign(dialogForm, { supplier_code: '', supplier_name: '', supplier_type: '', contact_person: '',
      phone: '', address: '', payment_terms: '', notes: '' })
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
        await supplierStore.updateSupplier(editTarget.value.id, { ...dialogForm })
        ElMessage.success('供应商更新成功')
      } else {
        await supplierStore.createSupplier({ ...dialogForm })
        ElMessage.success('供应商创建成功')
      }
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error((error as Error).message || '操作失败')
    } finally { saving.value = false }
  })
}

async function handleDelete(id: string) {
  try { await supplierStore.deleteSupplier(id); ElMessage.success('供应商已删除') }
  catch (error) { ElMessage.error((error as Error).message || '删除失败') }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    if (searchQuery.value.trim()) {
      const results = await window.api.supplierSearch(searchQuery.value.trim())
      searchResults.value = results
    } else { searchResults.value = null }
  }, 300)
}

function loadFiltered() { supplierStore.fetchSuppliers() }

onMounted(() => { supplierStore.fetchSuppliers() })
</script>

<style lang="scss" scoped>
.page-header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: var(--space-md); }
.filter-bar { display: flex; gap: var(--space-sm); margin-bottom: var(--space-md); }
.filter-search { max-width: 320px; }
</style>
