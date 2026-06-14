<template>
  <div class="product-form-view">
    <el-card shadow="never" class="form-card">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="120px"
        style="max-width: 720px;"
      >
        <el-row :gutter="24">
          <el-col :span="14">
            <el-form-item label="产品系列" prop="category_id">
              <el-select v-model="form.category_id" placeholder="请选择系列" @change="onCategoryChange">
                <el-option
                  v-for="cat in categoryStore.categories"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="产品系列">
              <el-select v-model="form.series_id" placeholder="请选择系列（可选）" clearable
                :disabled="!form.category_id">
                <el-option
                  v-for="s in filteredSeries"
                  :key="s.id"
                  :label="s.name"
                  :value="s.id"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="产品编码" prop="product_code">
              <el-input v-model="form.product_code" placeholder="例如：NYF-001" />
            </el-form-item>

            <el-form-item label="产品名称" prop="product_name">
              <el-input v-model="form.product_name" placeholder="例如：奶油风三门鞋柜" />
            </el-form-item>

            <el-form-item label="颜色">
              <el-input v-model="form.color" placeholder="例如：奶油白、原木色" />
            </el-form-item>

            <el-form-item label="型号">
              <el-input v-model="form.model" placeholder="产品型号" />
            </el-form-item>

            <el-form-item label="规格">
              <el-input v-model="form.specification" placeholder="尺寸、材质等规格信息" type="textarea" :rows="2" />
            </el-form-item>

            <el-form-item label="产品标签">
              <TagSelector v-model="selectedTagIds" />
            </el-form-item>

            <el-form-item label="产品状态" prop="status">
              <el-select v-model="form.status">
                <el-option label="立项" value="draft" />
                <el-option label="设计" value="design" />
                <el-option label="打样" value="prototype" />
                <el-option label="评审" value="review" />
                <el-option label="试产" value="trial" />
                <el-option label="量产" value="production" />
                <el-option label="停产" value="discontinued" />
              </el-select>
            </el-form-item>

            <el-form-item label="备注">
              <el-input v-model="form.notes" placeholder="备注信息" type="textarea" :rows="3" />
            </el-form-item>
          </el-col>

          <el-col :span="10">
            <el-form-item label="产品图片" label-width="80px">
              <div class="image-upload-area">
                <div class="image-preview" v-if="imagePreview" @click="selectImage">
                  <img :src="imagePreview" alt="产品图片预览" />
                  <div class="image-overlay">
                    <el-icon><Edit /></el-icon>
                    <span>更换图片</span>
                  </div>
                </div>
                <div class="image-placeholder" v-else @click="selectImage">
                  <el-icon :size="48"><Plus /></el-icon>
                  <span>上传产品图片</span>
                </div>
                <p class="image-tip">点击上传，支持 JPG、PNG</p>
              </div>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">
            {{ isEdit ? '保存修改' : '创建产品' }}
          </el-button>
          <el-button @click="router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '../stores/product.store'
import { useCategoryStore } from '../stores/category.store'
import { useSeriesStore } from '../stores/series.store'
import TagSelector from '../components/product/TagSelector.vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import type { Series } from '../../preload/index.d'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const categoryStore = useCategoryStore()
const seriesStore = useSeriesStore()

const formRef = ref<FormInstance>()
const submitting = ref(false)
const imagePreview = ref<string>('')
const selectedImagePath = ref<string>('')
const selectedTagIds = ref<string[]>([])

const isEdit = computed(() => route.path.includes('/edit'))

const form = reactive({
  category_id: '',
  series_id: '',
  product_code: '',
  product_name: '',
  color: '',
  model: '',
  specification: '',
  status: 'draft',
  notes: '',
  image_path: ''
})

const filteredSeries = computed(() => {
  if (!form.category_id) return seriesStore.series
  return seriesStore.series.filter(s => s.category_id === form.category_id)
})

function onCategoryChange() {
  form.series_id = ''
}

const rules: FormRules = {
  category_id: [{ required: true, message: '请选择系列', trigger: 'change' }],
  product_code: [{ required: true, message: '请输入产品编码', trigger: 'blur' }],
  product_name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

async function selectImage() {
  try {
    const files = await window.api.fsSelectFiles([
      { name: '图片文件', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'webp'] }
    ])
    if (!files || files.length === 0) return

    const filePath = files[0]
    selectedImagePath.value = filePath

    // Show preview via IPC data URL
    ElMessage.info('正在加载图片预览...')
    const dataUrl = await window.api.imageGetDataUrl(filePath)
    if (dataUrl) {
      imagePreview.value = dataUrl
      ElMessage.success('图片预览已加载')
    } else {
      ElMessage.error('图片加载失败: imageGetDataUrl 返回 null')
    }
  } catch (err) {
    ElMessage.warning('选择图片失败: ' + String(err))
  }
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (selectedImagePath.value) {
        form.image_path = selectedImagePath.value
      }

      if (isEdit.value) {
        await productStore.updateProduct(route.params.id as string, { ...form })
        ElMessage.success('产品更新成功')
        await window.api.productSetTags(route.params.id as string, selectedTagIds.value)
      } else {
        const product = await productStore.createProduct({ ...form })
        ElMessage.success('产品创建成功')
        await window.api.productSetTags(product.id, selectedTagIds.value)
      }
      router.push('/products')
    } catch (error) {
      ElMessage.error((error as Error).message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

onMounted(async () => {
  await categoryStore.fetchCategories()
  await seriesStore.fetchSeries()

  if (isEdit.value) {
    const product = await window.api.productGetById(route.params.id as string)
    if (product) {
      form.category_id = product.category_id
      form.series_id = product.series_id || ''
      form.product_code = product.product_code
      form.product_name = product.product_name
      form.color = product.color || ''
      form.model = product.model || ''
      form.specification = product.specification || ''
      form.status = product.status
      form.notes = product.notes || ''
      form.image_path = product.image_path || ''

      // Load existing tags
      const existingTags = await window.api.productGetTags(product.id)
      selectedTagIds.value = existingTags.map(t => t.id)

      // Use IPC data URL for preview
      if (product.image_path) {
        imagePreview.value = await window.api.imageGetDataUrl(product.image_path) || ''
      }
    }
  }
})
</script>

<style lang="scss" scoped>
.image-upload-area {
  text-align: center;
}

.image-preview {
  position: relative;
  width: 200px;
  height: 150px;
  margin: 0 auto;
  border-radius: var(--radius-lg);
  overflow: hidden;
  cursor: pointer;
  border: 2px solid var(--color-border-default);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .image-overlay {
    position: absolute;
    inset: 0;
    background: var(--color-bg-mask);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-sm);
    color: var(--color-bg-elevated);
    font-size: var(--font-size-caption);
    opacity: 0;
    transition: opacity var(--transition-normal);
  }

  &:hover .image-overlay {
    opacity: 1;
  }
}

.image-placeholder {
  width: 200px;
  height: 150px;
  margin: 0 auto;
  border: 2px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  cursor: pointer;
  color: var(--color-text-tertiary);
  transition: all var(--transition-normal);

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
    background-color: var(--color-bg-muted);
  }
}

.image-tip {
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  margin-top: var(--space-sm);
}
</style>
