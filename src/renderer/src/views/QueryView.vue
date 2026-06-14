<template>
  <div class="query-view">
    <!-- Search Bar -->
    <div class="query-toolbar">
      <el-input v-model="searchQuery" placeholder="搜索产品名称或编码..." clearable size="large" class="search-input"
        @input="doSearch" @clear="clearSearch">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <span class="data-source">数据源：{{ dataPath }}</span>
    </div>

    <!-- Search Results -->
    <div v-if="view === 'search'" class="query-content">
      <h3 class="section-title">搜索结果：{{ searchQuery }}</h3>
      <div v-for="p in searchResults" :key="p.name" class="product-card" @click="openProduct(p.category, p.name)">
        <div class="prod-name">{{ p.name }}</div>
        <div class="prod-meta">
          <el-tag size="small">{{ p.category }}</el-tag>
          <span>📄 {{ p.documentCount }} 份文档</span>
        </div>
      </div>
      <el-empty v-if="searchResults.length === 0" description="未找到匹配产品" />
    </div>

    <!-- Browse View -->
    <div v-else class="query-main">
      <div class="query-sidebar">
        <div v-for="cat in categories" :key="cat.name" class="sidebar-item" :class="{ active: activeCategory === cat.name }"
          @click="selectCategory(cat.name)">
          <el-icon><Folder /></el-icon>
          <span>{{ cat.name }}</span>
        </div>
      </div>

      <div class="query-body" v-if="activeCategory">
        <h3 class="section-title">{{ activeCategory }} · {{ products.length }} 款产品</h3>
        <div v-for="p in products" :key="p.name" class="product-card" @click="openProduct(activeCategory, p.name)">
          <div class="prod-name">{{ p.name }}</div>
          <div class="prod-meta">
            <span>📄 {{ p.documentCount }} 份文档</span>
            <el-tag v-for="dt in p.docTypes.slice(0, 6)" :key="dt.name" size="small" type="info">
              {{ dt.name.replace(/^\d+_/, '') }}
            </el-tag>
          </div>
        </div>
        <el-empty v-if="products.length === 0" description="暂无产品" />
      </div>

      <div class="query-body" v-else>
        <el-empty description="请选择左侧产品系列" />
      </div>
    </div>

    <!-- Product Detail Drawer -->
    <el-drawer v-model="drawerVisible" :title="currentProduct" size="70%" direction="rtl">
      <div v-if="documents.length === 0" style="padding:var(--space-xl);text-align:center;color:var(--color-text-tertiary)">加载中...</div>
      <div v-for="dt in documents" :key="dt.docType" class="doc-section">
        <h4>{{ dt.docType.replace(/^\d+_/, '') }} <span class="doc-count">· {{ dt.files.length }} 个文件</span></h4>
        <div v-for="f in dt.files" :key="f.name" class="doc-row">
          <span class="file-icon">{{ getFileIcon(f.ext) }}</span>
          <span class="file-name">{{ f.name }}</span>
          <span class="file-info">{{ formatSize(f.size) }} · {{ f.date }}</span>
          <el-button size="small" type="primary" plain @click="openFile(dt.docType, f.name)">打开</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const view = ref<'browse' | 'search'>('browse')
const searchQuery = ref('')
const searchResults = ref<Array<{ category: string; name: string; documentCount: number }>>([])
const categories = ref<Array<{ name: string }>>([])
const activeCategory = ref('')
const products = ref<Array<{ name: string; documentCount: number; docTypes: Array<{ name: string; count: number }> }>>([])
const documents = ref<Array<{ docType: string; files: Array<{ name: string; size: number; date: string; ext: string }> }>>([])
const drawerVisible = ref(false)
const currentCategory = ref('')
const currentProduct = ref('')
const dataPath = ref('')

async function loadCategories() {
  try { categories.value = await window.api.queryCategories() } catch { }
}

async function selectCategory(name: string) {
  activeCategory.value = name
  view.value = 'browse'
  searchQuery.value = ''
  try { products.value = await window.api.queryProducts(name) } catch { }
}

async function openProduct(cat: string, prod: string) {
  currentCategory.value = cat
  currentProduct.value = prod
  drawerVisible.value = true
  try {
    documents.value = await window.api.queryDocuments(cat, prod)
  } catch { }
}

function openFile(docType: string, fileName: string) {
  const relPath = currentCategory.value + '/' + currentProduct.value + '/' + docType + '/' + fileName
  window.api.queryOpenFile(relPath)
  ElMessage.success('正在打开文件...')
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function doSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    const q = searchQuery.value.trim()
    if (!q) { view.value = 'browse'; searchResults.value = []; return }
    view.value = 'search'
    try { searchResults.value = await window.api.querySearch(q) } catch { }
  }, 300)
}

function clearSearch() {
  view.value = 'browse'
  searchResults.value = []
}

function getFileIcon(ext: string): string {
  const m: Record<string, string> = {
    '.pdf': '📕', '.xlsx': '📊', '.xls': '📊', '.dwg': '📐', '.skp': '🏗️',
    '.jpg': '🖼️', '.jpeg': '🖼️', '.png': '🖼️', '.pptx': '📽️', '.rar': '📦',
    '.zip': '📦', '.doc': '📝', '.docx': '📝', '.csv': '📊'
  }
  return m[ext] || '📄'
}

function formatSize(bytes: number): string {
  if (!bytes) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

onMounted(async () => {
  await loadCategories()
  try { dataPath.value = await window.api.queryGetDataPath() } catch { }
  if (categories.value.length > 0) {
    selectCategory(categories.value[0].name)
  }
})
</script>

<style lang="scss" scoped>
.query-view { height: 100%; display: flex; flex-direction: column; }
.query-toolbar { display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-md); }
.search-input { width: 400px; }
.data-source { font-size: var(--font-size-caption); color: var(--color-text-tertiary); white-space: nowrap; }
.query-main { display: flex; flex: 1; overflow: hidden; }
.query-sidebar { width: 180px; flex-shrink: 0; background: var(--color-bg-elevated); border-radius: var(--radius-lg); border: 1px solid var(--color-border-default); overflow-y: auto; padding: var(--space-sm) 0; }
.sidebar-item { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) var(--space-md); cursor: pointer; color: var(--color-text-secondary); font-size: var(--font-size-body); transition: all var(--transition-fast); }
.sidebar-item:hover { background: var(--color-bg-muted); }
.sidebar-item.active { background: var(--color-bg-muted); color: var(--color-primary); font-weight: var(--font-weight-semibold); border-right: 3px solid var(--color-primary); }
.query-body { flex: 1; overflow-y: auto; padding: 0 var(--space-md); }
.query-content { flex: 1; overflow-y: auto; }
.section-title { font-size: var(--font-size-h2); font-weight: var(--font-weight-semibold); margin-bottom: var(--space-md); color: var(--color-text-secondary); }
.product-card { background: var(--color-bg-elevated); border: 1px solid var(--color-border-default); border-radius: var(--radius-lg); padding: var(--space-sm) var(--space-md); margin-bottom: var(--space-sm); cursor: pointer; transition: all var(--transition-fast); }
.product-card:hover { border-color: var(--color-primary); box-shadow: 0 2px 8px rgba(114, 94, 105, 0.1); }
.prod-name { font-size: var(--font-size-body); font-weight: var(--font-weight-semibold); color: var(--color-text-primary); margin-bottom: var(--space-sm); }
.prod-meta { font-size: var(--font-size-caption); color: var(--color-text-secondary); display: flex; gap: var(--space-sm); align-items: center; flex-wrap: wrap; }
.doc-section { margin-bottom: var(--space-md); }
.doc-section h4 { font-size: var(--font-size-body); font-weight: var(--font-weight-semibold); color: var(--color-text-secondary); margin-bottom: var(--space-sm); padding-bottom: var(--space-sm); border-bottom: 1px solid var(--color-border-subtle); }
.doc-count { font-weight: var(--font-weight-regular); font-size: var(--font-size-caption); color: var(--color-text-tertiary); }
.doc-row { display: flex; align-items: center; padding: var(--space-sm); background: var(--color-bg-elevated); border-radius: var(--radius-md); margin-bottom: var(--space-xs); border: 1px solid var(--color-border-subtle); }
.doc-row:hover { border-color: var(--color-border-strong); }
.file-icon { font-size: var(--font-size-h2); margin-right: var(--space-sm); }
.file-name { flex: 1; font-size: var(--font-size-caption); color: var(--color-text-secondary); }
.file-info { font-size: var(--font-size-caption); color: var(--color-text-tertiary); margin: 0 var(--space-sm); white-space: nowrap; }
</style>
