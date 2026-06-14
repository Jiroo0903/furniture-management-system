<template>
  <div class="product-list-view">
    <!-- Filter Bar -->
    <el-card shadow="never" class="filter-card">
      <el-row :gutter="16" align="middle">
        <el-col :span="6">
          <el-select v-model="filterCategory" placeholder="选择分类" clearable style="width:100%" @change="loadProducts">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-input v-model="searchQuery" placeholder="搜索产品名称/编码" clearable @input="onSearch" @clear="loadProducts">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-col>
        <el-col :span="4" :offset="8" style="text-align:right">
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="table"><el-icon><List /></el-icon></el-radio-button>
            <el-radio-button value="card"><el-icon><Grid /></el-icon></el-radio-button>
          </el-radio-group>
        </el-col>
      </el-row>
    </el-card>

    <!-- Table View -->
    <el-card v-if="viewMode === 'table'" shadow="never" class="mt-16">
      <el-table :data="displayProducts" v-loading="loading" stripe empty-text="暂无产品数据">
        <el-table-column prop="name" label="产品编码/名称" min-width="280" sortable>
          <template #default="{ row }">{{ row.name }}</template>
        </el-table-column>
        <el-table-column label="分类" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ row._category || activeCategory || '全部' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="文档数" width="90" prop="documentCount" sortable />
        <el-table-column label="文档类型" min-width="320">
          <template #default="{ row }">
            <el-tag v-for="dt in row.docTypes" :key="dt.name" size="small" type="info" class="mr-8" style="margin-bottom:4px">
              {{ shortName(dt.name) }} ({{ dt.count }})
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="openProd(row)">查看文档</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Card View -->
    <div v-else class="product-cards mt-16">
      <el-empty v-if="displayProducts.length === 0 && !loading" description="暂无产品" />
      <el-row :gutter="16">
        <el-col v-for="p in displayProducts" :key="p.name" :xs="24" :sm="12" :md="8" :lg="6" class="mb-16">
          <el-card shadow="hover" class="product-card" @click="openProd(p)">
            <div class="card-image">
              <div class="card-image-placeholder">
                <el-icon :size="36"><Folder /></el-icon>
              </div>
            </div>
            <div class="card-content">
              <div class="card-code">{{ p._category || activeCategory || '' }}</div>
              <div class="card-name">{{ p.name }}</div>
              <div class="card-meta">
                <el-tag size="small">📄 {{ p.documentCount }} 份文档</el-tag>
                <el-tag v-for="dt in p.docTypes.slice(0,3)" :key="dt.name" size="small" type="info">{{ shortName(dt.name) }}</el-tag>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- Document Drawer -->
    <el-drawer v-model="drawer" :title="prod" size="65%">
      <div class="drawer-body">
        <div v-for="g in docs" :key="g.docType" class="dg">
          <h4>{{ shortName(g.docType) }} <span>· {{ g.files.length }} 个文件</span></h4>
          <div v-for="f in g.files" :key="f.name" class="dr">
            <span class="fi">{{ fileIcon(f.ext) }}</span>
            <span class="fn">{{ f.name }}</span>
            <span class="fs">{{ fmtSize(f.size) }} · {{ f.date }}</span>
            <el-button size="small" type="primary" plain @click="openFile(g.docType, f.name)">打开</el-button>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const loading = ref(false)
const viewMode = ref<'table' | 'card'>('table')
const filterCategory = ref('')
const searchQuery = ref('')
const categories = ref<string[]>([])
const activeCategory = ref('')
const products = ref<ProductInfo[]>([])
const searchResults = ref<any[] | null>(null)
const drawer = ref(false)
const prod = ref('')
const docs = ref<DocGroup[]>([])

const displayProducts = computed(() => {
  if (searchResults.value !== null) return searchResults.value
  return products.value
})

async function loadCategories() {
  try { categories.value = await window.api.categories() } catch { }
}

async function loadProducts() {
  loading.value = true
  try {
    searchResults.value = null
    if (filterCategory.value) {
      activeCategory.value = filterCategory.value
      products.value = await window.api.products(filterCategory.value)
    } else {
      activeCategory.value = ''
      const all: any[] = []
      for (const c of categories.value) {
        const prods = await window.api.products(c)
        prods.forEach((p: any) => p._category = c)
        all.push(...prods)
      }
      products.value = all
    }
  } finally { loading.value = false }
}

let searchTimer: any = null
function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    const q = searchQuery.value.trim()
    if (!q) { searchResults.value = null; return }
    try {
      const results = await window.api.search(q)
      searchResults.value = results.map((r: any) => ({
        name: r.name, documentCount: r.documentCount, docTypes: [] as DocTypeInfo[], _category: r.category
      }))
    } catch { }
  }, 300)
}

function openProd(row: any) {
  prod.value = row.name
  drawer.value = true
  const cat = row._category || activeCategory.value
  window.api.documents(cat, row.name).then((d: DocGroup[]) => { docs.value = d })
}

function openFile(dt: string, fn: string) {
  const cat = activeCategory.value || filterCategory.value
  window.api.openFile(cat + '/' + prod.value + '/' + dt + '/' + fn)
}

function shortName(n: string) { return n.replace(/^\d+_/, '') }
function fileIcon(e: string) { const m: Record<string,string>={'.pdf':'📕','.xlsx':'📊','.xls':'📊','.dwg':'📐','.skp':'🏗️','.jpg':'🖼️','.jpeg':'🖼️','.png':'🖼️','.pptx':'📽️','.rar':'📦','.zip':'📦'}; return m[e]||'📄' }
function fmtSize(b: number) { if(!b) return '0 B'; if(b<1024) return b+' B'; if(b<1048576) return (b/1024).toFixed(1)+' KB'; return (b/1048576).toFixed(1)+' MB' }

onMounted(async () => {
  await loadCategories()
  if (categories.value.length) {
    filterCategory.value = categories.value[0]
    await loadProducts()
  }
})
</script>

<style lang="scss" scoped>
.product-list-view {}
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 20px; font-weight: 600; }
.filter-card { margin-bottom: 0; }

.product-cards {
  .product-card {
    cursor: pointer; transition: transform .2s, box-shadow .2s; overflow: hidden;
    &:hover { transform: translateY(-2px); }
    .card-image { height: 160px; margin: -20px -20px 12px -20px; overflow: hidden; background-color: #F5F1EE; }
    .card-image-placeholder { width:100%; height:100%; display:flex; align-items:center; justify-content:center; color: #C9C0BE; }
    .card-code { font-size: 13px; color: #8E7C86; margin-bottom: 4px; }
    .card-name { font-size: 15px; font-weight: 600; margin-bottom: 4px; word-break: break-all; }
    .card-meta { display: flex; gap: 4px; flex-wrap: wrap; }
  }
}

.drawer-body { padding: 0 4px; }
.dg { margin-bottom: 20px; h4 { font-size: 14px; font-weight: 600; color: #3D3840; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #EFEBE8; span { font-weight: 400; font-size: 12px; color: #A99AA3; } } }
.dr { display: flex; align-items: center; padding: 7px 10px; background: #fff; border-radius: 6px; margin-bottom: 4px; border: 1px solid #EFEBE8; gap: 10px; &:hover { border-color: #C9C0BE; } .fi { font-size: 18px; flex-shrink: 0; } .fn { flex: 1; font-size: 13px; color: #3D3840; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .fs { font-size: 11px; color: #A99AA3; white-space: nowrap; flex-shrink: 0; } }
</style>
