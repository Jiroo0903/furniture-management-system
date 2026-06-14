<template>
  <div class="product-detail-view" v-loading="loading">
    <!-- Product Info Header -->
    <el-card shadow="never" class="product-header">
      <div class="header-main">
        <div class="header-info">
          <div class="header-info-row">
            <!-- 产品图片 -->
            <div class="header-image" v-if="headerImageUrl">
              <img :src="headerImageUrl" alt="产品图片" />
            </div>
            <div class="header-text">
              <h2 class="product-name">{{ product?.product_name }}</h2>
              <div class="product-meta">
                <el-tag type="primary">{{ product?.product_code }}</el-tag>
                <el-tag>{{ categoryStore.getCategoryName(product?.category_id || '') }}</el-tag>
                <el-tag v-if="product?.color" effect="plain">{{ product.color }}</el-tag>
                <el-tag :type="statusTagType[product?.status || ''] || 'info'">
                  {{ statusLabel(product?.status || '') }}
                </el-tag>
              </div>
              <div v-if="productTags.length > 0" class="product-tags">
                <el-tag
                  v-for="tag in productTags"
                  :key="tag.id"
                  size="small"
                  :type="tag.tag_type === 'material' ? 'success' : tag.tag_type === 'space' ? 'warning' : ''"
                  effect="plain"
                >
                  {{ tag.name }}
                </el-tag>
              </div>
              <div v-if="seriesName" class="product-series" style="margin-top: var(--space-xs);">
                <span style="color: var(--color-text-tertiary); font-size: var(--font-size-caption);">系列：{{ seriesName }}</span>
              </div>
              <div v-if="product?.model || product?.specification" class="product-spec">
                <span v-if="product?.model"><strong>型号：</strong>{{ product.model }}</span>
                <span v-if="product?.specification"><strong>规格：</strong>{{ product.specification }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <el-button @click="router.push(`/products/${product?.id}/bom`)">
            <el-icon><Goods /></el-icon> BOM管理
          </el-button>
          <el-button @click="router.push(`/products/${product?.id}/edit`)">
            <el-icon><Edit /></el-icon> 编辑
          </el-button>
          <el-popconfirm title="确定删除该产品及所有文档？" @confirm="handleDelete">
            <template #reference>
              <el-button type="danger">
                <el-icon><Delete /></el-icon> 删除
              </el-button>
            </template>
          </el-popconfirm>
        </div>
      </div>
      <!-- Document completion progress -->
      <div class="doc-progress">
        <div class="progress-label">文档完成度：{{ completedCount }}/{{ requiredCount }} 必填文档</div>
        <el-progress
          :percentage="requiredCount > 0 ? Math.round((completedCount / requiredCount) * 100) : 0"
          :stroke-width="8"
          :color="completionColor"
        />
      </div>
    </el-card>

    <!-- Tabs -->
    <el-tabs v-model="activeTab" class="mt-16">
      <!-- Tab 1: Document Management -->
      <el-tab-pane label="文档资料" name="documents">
        <div class="doc-layout">
          <!-- Left: Document Type Tree -->
          <div class="doc-tree-panel">
            <el-card shadow="never">
              <template #header>
                <span>文档类型</span>
              </template>
              <div class="doc-tree">
                <div
                  v-for="node in docTypeTree"
                  :key="node.id"
                  class="doc-tree-root"
                >
                  <!-- Root node -->
                  <div
                    class="doc-tree-item"
                    :class="{ active: selectedDocType === node.id }"
                    @click="selectDocType(node)"
                  >
                    <el-icon><Folder /></el-icon>
                    <span>{{ node.name }}</span>
                    <el-badge
                      v-if="getDocCount(node) > 0"
                      :value="getDocCount(node)"
                      type="primary"
                      class="doc-badge"
                    />
                  </div>
                  <!-- Children -->
                  <div v-if="node.children.length > 0" class="doc-tree-children">
                    <div
                      v-for="child in node.children"
                      :key="child.id"
                      class="doc-tree-item child"
                      :class="{ active: selectedDocType === child.id }"
                      @click="selectDocType(child)"
                    >
                      <el-icon><Document /></el-icon>
                      <span>{{ child.name }}</span>
                      <el-badge
                        v-if="getDocCount(child) > 0"
                        :value="getDocCount(child)"
                        type="success"
                        class="doc-badge"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </el-card>
          </div>

          <!-- Right: Document List -->
          <div class="doc-content-panel">
            <el-card shadow="never">
              <template #header>
                <div class="doc-content-header">
                  <span>{{ selectedDocTypeName }}</span>
                  <div>
                    <el-button type="primary" size="small" @click="triggerUpload">
                      <el-icon><Upload /></el-icon> 上传文件
                    </el-button>
                    <el-button size="small" @click="handleRefreshDocs">
                      <el-icon><Refresh /></el-icon> 刷新
                    </el-button>
                  </div>
                </div>
              </template>

              <!-- File Drop Zone -->
              <div
                class="drop-zone"
                :class="{ 'is-dragover': isDragover }"
                @dragover.prevent="isDragover = true"
                @dragleave.prevent="isDragover = false"
                @drop.prevent="handleDrop"
              >
                <el-icon :size="40" color="var(--color-text-tertiary)"><UploadFilled /></el-icon>
                <p>拖拽文件到此处上传</p>
              </div>

              <!-- Document List -->
              <el-table
                :data="currentDocs"
                stripe
                empty-text="暂无文档，请上传文件"
                class="mt-16"
              >
                <el-table-column prop="file_name" label="文件名" min-width="250">
                  <template #default="{ row }">
                    <el-link type="primary" @click="previewDocument(row)">
                      {{ row.file_name }}
                    </el-link>
                  </template>
                </el-table-column>
                <el-table-column label="版本" width="80">
                  <template #default="{ row }">
                    <el-tag size="small">v{{ row.version }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="file_size" label="大小" width="100">
                  <template #default="{ row }">
                    {{ formatFileSize(row.file_size) }}
                  </template>
                </el-table-column>
                <el-table-column prop="uploaded_at" label="上传时间" width="170" />
                <el-table-column label="操作" width="260" fixed="right">
                  <template #default="{ row }">
                    <el-button text type="primary" size="small" @click="previewDocument(row)">预览</el-button>
                    <el-button text size="small" @click="handleDownload(row)">下载</el-button>
                    <el-button text size="small" @click="showVersionHistory(row)">版本历史</el-button>
                    <el-popconfirm title="确定删除该文档？" @confirm="handleDeleteDoc(row.id)">
                      <template #reference>
                        <el-button text type="danger" size="small">删除</el-button>
                      </template>
                    </el-popconfirm>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>
        </div>
      </el-tab-pane>

      <!-- Tab 2: Development Log -->
      <el-tab-pane label="开发日志" name="devlog">
        <DevLogPanel :product-id="product?.id || ''" />
      </el-tab-pane>

      <!-- Tab 3: Lifecycle -->
      <el-tab-pane label="生命周期" name="lifecycle">
        <div v-if="product" class="lifecycle-content">
          <StatusStepper :product-id="product.id" :current-status="product.status" @changed="onStatusChanged" />
          <el-divider />
          <StatusTimeline :product-id="product.id" />
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- Preview Dialog -->
    <el-dialog v-model="previewVisible" :title="previewFile?.file_name || '文件预览'" width="80%" top="5vh">
      <div v-if="previewFile" class="preview-container">
        <!-- Image -->
        <div v-if="isImage(previewFile.file_name)" class="preview-image">
          <img :src="'file://' + previewAbsolutePath" style="max-width: 100%; max-height: 70vh;" />
        </div>
        <!-- PDF -->
        <div v-else-if="isPdf(previewFile.file_name)" class="preview-pdf">
          <p>PDF 文件预览：</p>
          <el-button type="primary" @click="openFileExternally">使用外部程序打开</el-button>
        </div>
        <!-- Excel -->
        <div v-else-if="isExcel(previewFile.file_name)" class="preview-excel">
          <p>Excel 文件预览：</p>
          <el-button type="primary" @click="openFileExternally">使用外部程序打开</el-button>
        </div>
        <!-- Other -->
        <div v-else class="preview-other">
          <el-icon :size="60" color="var(--color-text-tertiary)"><Document /></el-icon>
          <p>暂不支持预览此文件类型</p>
          <el-button type="primary" @click="openFileExternally">使用外部程序打开</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- Version History Dialog -->
    <el-dialog v-model="versionVisible" title="版本历史" width="650px">
      <el-timeline v-if="versions.length > 0">
        <el-timeline-item
          v-for="ver in versions"
          :key="ver.id"
          :timestamp="ver.created_at"
          placement="top"
        >
          <el-card shadow="never">
            <p><strong>版本 v{{ ver.version }}</strong></p>
            <p>文件：{{ ver.file_name }}</p>
            <p>大小：{{ formatFileSize(ver.file_size) }}</p>
            <p v-if="ver.change_note">说明：{{ ver.change_note }}</p>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无历史版本" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '../stores/product.store'
import { useCategoryStore } from '../stores/category.store'
import { useDocumentStore } from '../stores/document.store'
import type { Document, DocTypeTreeNode, DocumentVersion, Tag, Series } from '../../preload/index.d'
import { ElMessage } from 'element-plus'
import DevLogPanel from '../components/devlog/DevLogPanel.vue'
import StatusStepper from '../components/product/StatusStepper.vue'
import StatusTimeline from '../components/product/StatusTimeline.vue'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const categoryStore = useCategoryStore()
const documentStore = useDocumentStore()

const loading = ref(false)
const activeTab = ref('documents')
const isDragover = ref(false)
const selectedDocType = ref('')
const selectedDocTypeName = ref('请选择文档类型')
const product = ref<Product | null>(null)

// Preview
const previewVisible = ref(false)
const previewFile = ref<Document | null>(null)

// Version history
const versionVisible = ref(false)
const versions = ref<DocumentVersion[]>([])

// Statistics
const completedCount = ref(0)
const requiredCount = ref(0)

const docTypeTree = computed(() => documentStore.docTypeTree)
const currentDocs = computed(() => {
  if (!selectedDocType.value) return []
  return documentStore.documents.filter((d) => d.document_type_id === selectedDocType.value)
})

const previewAbsolutePath = computed(() => {
  // In Electron, file:// protocol is used
  return previewFile.value?.file_path || ''
})

const completionColor = computed(() => {
  const pct = requiredCount.value > 0 ? (completedCount.value / requiredCount.value) * 100 : 0
  if (pct >= 80) return '#7B9B6A'
  if (pct >= 50) return '#C9A96E'
  return '#B5635E'
})

const headerImageUrl = ref<string | null>(null)
const productTags = ref<Tag[]>([])
const seriesName = ref<string>('')

const statusTagType: Record<string, string> = {
  draft: 'info', design: '', prototype: 'warning', review: 'danger',
  trial: 'warning', production: 'success', discontinued: 'info'
}

function statusLabel(s: string): string {
  const map: Record<string, string> = {
    draft: '立项', design: '设计', prototype: '打样', review: '评审',
    trial: '试产', production: '量产', discontinued: '停产'
  }
  return map[s] || s
}

function selectDocType(node: DocTypeTreeNode) {
  selectedDocType.value = node.id
  selectedDocTypeName.value = node.name
  loadDocs()
}

async function onStatusChanged() {
  if (!product.value) return
  const updated = await window.api.productGetById(product.value.id)
  if (updated) product.value = updated
}

function getDocCount(node: DocTypeTreeNode): number {
  let count = documentStore.documents.filter((d) => d.document_type_id === node.id).length
  for (const child of node.children) {
    count += documentStore.documents.filter((d) => d.document_type_id === child.id).length
  }
  return count
}

async function loadDocs() {
  const productId = route.params.id as string
  if (selectedDocType.value) {
    await documentStore.fetchDocuments(productId, selectedDocType.value)
  } else {
    await documentStore.fetchDocuments(productId)
  }
}

async function handleRefreshDocs() {
  const productId = route.params.id as string
  await documentStore.fetchDocuments(productId)
  await updateStats()
}

async function triggerUpload() {
  if (!selectedDocType.value) {
    ElMessage.warning('请先选择文档类型')
    return
  }

  try {
    const files = await window.api.fsSelectFiles()
    if (!files || files.length === 0) return

    for (const filePath of files) {
      await documentStore.uploadDocument(
        route.params.id as string,
        selectedDocType.value,
        filePath
      )
    }
    ElMessage.success('文档上传成功')
    await loadDocs()
    await updateStats()
  } catch (error) {
    ElMessage.error((error as Error).message || '上传失败')
  }
}

async function handleDrop(event: DragEvent) {
  isDragover.value = false
  if (!selectedDocType.value) {
    ElMessage.warning('请先选择文档类型')
    return
  }

  const files = event.dataTransfer?.files
  if (!files || files.length === 0) return

  try {
    for (const file of Array.from(files)) {
      // @ts-ignore - Electron exposes path on File object
      const filePath = file.path
      if (filePath) {
        await documentStore.uploadDocument(
          route.params.id as string,
          selectedDocType.value,
          filePath
        )
      }
    }
    ElMessage.success('文档上传成功')
    await loadDocs()
    await updateStats()
  } catch (error) {
    ElMessage.error((error as Error).message || '上传失败')
  }
}

function previewDocument(doc: Document) {
  previewFile.value = doc
  previewVisible.value = true

  // Open with external program for known types
  if (isImage(doc.file_name) || isPdf(doc.file_name)) {
    // Try inline preview first; fallback to external
  }
  // For most files, open externally
  window.api.documentOpenFile(doc.file_path)
}

function openFileExternally() {
  if (previewFile.value) {
    window.api.documentOpenFile(previewFile.value.file_path)
  }
}

async function handleDownload(doc: Document) {
  try {
    await window.api.documentDownload(doc.id)
  } catch (error) {
    ElMessage.error((error as Error).message || '下载失败')
  }
}

async function showVersionHistory(doc: Document) {
  versions.value = await documentStore.getVersions(doc.id)
  versionVisible.value = true
}

async function handleDeleteDoc(docId: string) {
  try {
    await documentStore.deleteDocument(docId, route.params.id as string)
    // Also refresh local filtered list
    documentStore.documents = documentStore.documents.filter((d) => d.id !== docId)
    ElMessage.success('文档已删除')
    await updateStats()
  } catch (error) {
    ElMessage.error((error as Error).message || '删除失败')
  }
}

async function handleDelete() {
  try {
    await productStore.deleteProduct(route.params.id as string)
    ElMessage.success('产品已删除')
    router.push('/products')
  } catch (error) {
    ElMessage.error((error as Error).message || '删除失败')
  }
}

function isImage(filename: string): boolean {
  return /\.(png|jpg|jpeg|gif|bmp|webp|svg)$/i.test(filename)
}

function isPdf(filename: string): boolean {
  return /\.pdf$/i.test(filename)
}

function isExcel(filename: string): boolean {
  return /\.(xlsx|xls|csv)$/i.test(filename)
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

async function updateStats() {
  const productId = route.params.id as string
  const missing = await documentStore.computeMissingDocs(productId)
  const allTypes = documentStore.docTypeTree

  let totalRequired = 0
  function countRequired(nodes: DocTypeTreeNode[]) {
    for (const n of nodes) {
      if (n.is_required) totalRequired++
      if (n.children.length > 0) countRequired(n.children)
    }
  }
  countRequired(allTypes)
  requiredCount.value = totalRequired
  completedCount.value = Math.max(0, totalRequired - missing.length)
}

onMounted(async () => {
  loading.value = true
  try {
    const productId = route.params.id as string

    await categoryStore.fetchCategories()
    await documentStore.fetchDocTypeTree()

    product.value = await window.api.productGetById(productId)

    // Use IPC data URL for image
    if (product.value?.image_path) {
      headerImageUrl.value = await window.api.imageGetDataUrl(product.value.image_path) || ''
    }

    await documentStore.fetchDocuments(productId)
    await updateStats()

    productTags.value = await window.api.productGetTags(productId)

    if (product.value?.series_id) {
      const s = await window.api.seriesGetById(product.value.series_id)
      seriesName.value = s?.name || ''
    }

    // Auto-select first document type
    if (docTypeTree.value.length > 0) {
      selectDocType(docTypeTree.value[0])
    }
  } finally {
    loading.value = false
  }
})
</script>

<style lang="scss" scoped>
.product-header {
  .header-main {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: var(--space-md);
  }

  .header-info-row {
    display: flex;
    gap: var(--space-md);
    align-items: flex-start;
  }

  .header-image {
    width: 120px;
    height: 90px;
    border-radius: var(--radius-lg);
    overflow: hidden;
    flex-shrink: 0;
    border: 1px solid var(--color-border-default);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .product-name {
    font-size: var(--font-size-h1);
    font-weight: var(--font-weight-bold);
    margin-bottom: var(--space-sm);
  }

  .product-meta {
    display: flex;
    gap: var(--space-sm);
    margin-bottom: var(--space-sm);
    flex-wrap: wrap;
  }

  .product-spec {
    display: flex;
    gap: var(--space-lg);
    font-size: var(--font-size-caption);
    color: var(--color-text-secondary);
  }

  .header-actions {
    display: flex;
    gap: var(--space-sm);
    flex-shrink: 0;
  }

  .doc-progress {
    .progress-label {
      font-size: var(--font-size-caption);
      color: var(--color-text-tertiary);
      margin-bottom: var(--space-sm);
    }
  }
}

.doc-layout {
  display: flex;
  gap: var(--space-md);
  min-height: 500px;
}

.doc-tree-panel {
  width: 260px;
  flex-shrink: 0;

  .doc-tree {
    .doc-tree-item {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-sm) var(--space-md);
      border-radius: var(--radius-md);
      cursor: pointer;
      font-size: var(--font-size-caption);
      transition: all var(--transition-fast);

      &:hover {
        background-color: var(--color-bg-muted);
      }

      &.active {
        background-color: var(--color-primary-bg);
        color: var(--el-color-primary);
        font-weight: var(--font-weight-medium);
      }

      &.child {
        padding-left: var(--space-xl);
        font-size: var(--font-size-caption);
      }

      .doc-badge {
        margin-left: auto;
      }
    }

    .doc-tree-children {
      margin: 2px 0;
    }
  }
}

.doc-content-panel {
  flex: 1;
  min-width: 0;
}

.doc-content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.drop-zone {
  border: 2px dashed var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  text-align: center;
  color: var(--color-text-tertiary);
  transition: all var(--transition-normal);

  &.is-dragover {
    border-color: var(--el-color-primary);
    background-color: var(--color-primary-bg);
    color: var(--el-color-primary);
  }

  p {
    margin-top: var(--space-sm);
  }
}

.preview-container {
  text-align: center;

  .preview-image img {
    max-width: 100%;
    max-height: 65vh;
    object-fit: contain;
  }

  p {
    margin: var(--space-md) 0;
    color: var(--color-text-tertiary);
  }
}
</style>
