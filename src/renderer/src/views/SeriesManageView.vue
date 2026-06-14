<template>
  <div class="series-view">
    <div class="page-header">
      <el-button type="primary" @click="showDialog(null)">
        <el-icon><Plus /></el-icon>
        新增系列
      </el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="seriesStore.series" v-loading="seriesStore.loading" stripe
        empty-text="暂无系列，请点击「新增系列」创建">
        <el-table-column prop="name" label="系列名称" min-width="200" />
        <el-table-column label="所属系列" width="150">
          <template #default="{ row }">
            <el-tag size="small">{{ getCategoryName(row.category_id) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="200" />
        <el-table-column prop="sort_order" label="排序" width="100" />
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showDialog(row)">编辑</el-button>
            <el-popconfirm title="确定删除该系列？" confirm-button-text="确定删除" cancel-button-text="取消"
              @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editTarget ? '编辑系列' : '新增系列'" width="500px">
      <el-form ref="dialogFormRef" :model="dialogForm" :rules="dialogRules" label-width="80px">
        <el-form-item label="所属系列" prop="category_id">
          <el-select v-model="dialogForm.category_id" placeholder="选择系列">
            <el-option v-for="cat in categoryStore.categories" :key="cat.id" :label="cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="dialogForm.name" placeholder="例如：RIVO 48" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="dialogForm.description" placeholder="系列描述" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="dialogForm.sort_order" :min="0" :max="999" />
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
import { ref, reactive, onMounted } from 'vue'
import { useSeriesStore } from '../stores/series.store'
import { useCategoryStore } from '../stores/category.store'
import type { Series } from '../../preload/index.d'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const seriesStore = useSeriesStore()
const categoryStore = useCategoryStore()

const dialogVisible = ref(false)
const dialogFormRef = ref<FormInstance>()
const saving = ref(false)
const editTarget = ref<Series | null>(null)

const dialogForm = reactive({
  category_id: '',
  name: '',
  description: '',
  sort_order: 0
})

const dialogRules: FormRules = {
  category_id: [{ required: true, message: '请选择系列', trigger: 'change' }],
  name: [{ required: true, message: '请输入系列名称', trigger: 'blur' }]
}

function getCategoryName(id: string): string {
  return categoryStore.getCategoryName(id)
}

function showDialog(s: Series | null) {
  editTarget.value = s
  if (s) {
    dialogForm.category_id = s.category_id
    dialogForm.name = s.name
    dialogForm.description = s.description || ''
    dialogForm.sort_order = s.sort_order
  } else {
    dialogForm.category_id = ''
    dialogForm.name = ''
    dialogForm.description = ''
    dialogForm.sort_order = 0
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
        await seriesStore.updateSeries(editTarget.value.id, { ...dialogForm })
        ElMessage.success('系列更新成功')
      } else {
        await seriesStore.createSeries({ ...dialogForm })
        ElMessage.success('系列创建成功')
      }
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error((error as Error).message || '操作失败')
    } finally {
      saving.value = false
    }
  })
}

async function handleDelete(id: string) {
  try {
    await seriesStore.deleteSeries(id)
    ElMessage.success('系列已删除')
  } catch (error) {
    ElMessage.error((error as Error).message || '删除失败')
  }
}

onMounted(async () => {
  await categoryStore.fetchCategories()
  await seriesStore.fetchSeries()
})
</script>

<style lang="scss" scoped>
.page-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-bottom: var(--space-md);
}


</style>
