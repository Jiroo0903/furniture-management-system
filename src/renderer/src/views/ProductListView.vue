<template>
  <div class="product-list-view">
    <div class="page-header">
      <el-button type="primary" @click="router.push('/products/new')">
        <el-icon><Plus /></el-icon>
        新增产品
      </el-button>
    </div>

    <!-- Filter Bar -->
    <el-card shadow="never" class="filter-card">
      <div class="filter-bar">
        <el-select v-model="filterCategory" placeholder="选择系列" clearable style="width: 200px"
          @change="loadProducts">
          <el-option
            v-for="cat in categoryStore.categories"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id"
          />
        </el-select>
        <el-select v-model="filterStatus" placeholder="产品状态" clearable style="width: 140px"
          @change="loadProducts">
          <el-option label="立项" value="draft" />
          <el-option label="设计" value="design" />
          <el-option label="打样" value="prototype" />
          <el-option label="评审" value="review" />
          <el-option label="试产" value="trial" />
          <el-option label="量产" value="production" />
          <el-option label="停产" value="discontinued" />
        </el-select>
        <el-select v-model="filterTag" placeholder="标签筛选" clearable style="width: 140px"
          @change="loadProducts">
          <el-option
            v-for="t in allTags"
            :key="t.id"
            :label="t.name"
            :value="t.id"
          />
        </el-select>
        <el-input v-model="searchQuery" placeholder="搜索产品名称/编码" clearable class="filter-search"
          @input="onSearch" @clear="loadProducts">
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-radio-group v-model="viewMode" size="small" class="view-toggle">
          <el-radio-button value="table"><el-icon><List /></el-icon></el-radio-button>
          <el-radio-button value="card"><el-icon><Grid /></el-icon></el-radio-button>
        </el-radio-group>
      </div>
    </el-card>

    <!-- Table View -->
    <el-card v-if="viewMode === 'table'" shadow="never" class="mt-16">
      <el-table :data="displayProducts" v-loading="loading" stripe empty-text="暂无产品，请点击「新增产品」创建">
        <el-table-column prop="product_code" label="产品编码" width="150" sortable />
        <el-table-column prop="product_name" label="产品名称" min-width="200" />
        <el-table-column label="系列" width="120">
          <template #default="{ row }">
            <el-tag size="small">{{ categoryStore.getCategoryName(row.category_id) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="model" label="型号" width="120" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              size="small"
              :type="statusTagType[row.status] || 'info'"
            >
              {{ statusMap[row.status] || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="router.push(`/products/${row.id}`)">详情</el-button>
            <el-button text size="small" @click="router.push(`/products/${row.id}/edit`)">编辑</el-button>
            <el-popconfirm title="确定要删除该产品吗？" confirm-button-text="删除" cancel-button-text="取消"
              @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Card View -->
    <div v-else class="product-cards mt-16">
      <el-empty v-if="displayProducts.length === 0 && !loading" description="暂无产品" />
      <el-row :gutter="16">
        <el-col v-for="product in displayProducts" :key="product.id" :xs="24" :sm="12" :md="8" :lg="6" class="mb-16">
          <el-card shadow="hover" class="product-card" @click="router.push(`/products/${product.id}`)">
            <div class="card-image">
              <img v-if="getImageUrl(product)" :src="getImageUrl(product)!" alt="产品图片" />
              <div v-else class="card-image-placeholder">
                <el-icon :size="36"><Goods /></el-icon>
              </div>
            </div>
            <div class="card-content">
              <div class="card-code">{{ product.product_code }}</div>
              <div class="card-name">{{ product.product_name }}</div>
              <div v-if="product.color" class="card-color">
                <span class="color-label">颜色：</span>{{ product.color }}
              </div>
              <div class="card-meta">
                <el-tag size="small">{{ categoryStore.getCategoryName(product.category_id) }}</el-tag>
                <el-tag
                  size="small"
                  :type="statusTagType[product.status] || 'info'"
                >
                  {{ statusMap[product.status] || product.status }}
                </el-tag>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '../stores/product.store'
import { useCategoryStore } from '../stores/category.store'
import type { Tag } from '../../preload/index.d'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const categoryStore = useCategoryStore()

const loading = ref(false)
const viewMode = ref<'table' | 'card'>('card')
const filterCategory = ref('')
const filterStatus = ref('')
const filterTag = ref('')
const searchQuery = ref('')
const searchResults = ref<Product[] | null>(null)
const imageUrls = ref<Record<string, string>>({})
const allTags = ref<Tag[]>([])

function getImageUrl(product: Product): string | null {
  return imageUrls.value[product.id] || null
}

async function resolveImagePaths(products: Product[]) {
  const promises = products
    .filter(p => p.image_path && !imageUrls.value[p.id])
    .map(async (p) => {
      const dataUrl = await window.api.imageGetDataUrl(p.image_path!)
      if (dataUrl) {
        imageUrls.value[p.id] = dataUrl
      }
    })
  await Promise.all(promises)
}

const statusMap: Record<string, string> = {
  draft: '立项',
  design: '设计',
  prototype: '打样',
  review: '评审',
  trial: '试产',
  production: '量产',
  discontinued: '停产'
}

const statusTagType: Record<string, string> = {
  draft: 'info',
  design: '',
  prototype: 'warning',
  review: 'danger',
  trial: 'warning',
  production: 'success',
  discontinued: 'info'
}

const displayProducts = computed(() => {
  if (searchResults.value !== null) return searchResults.value
  return productStore.products
})

async function loadProducts() {
  loading.value = true
  try {
    if (filterTag.value) {
      productStore.products = await window.api.productListByTag(filterTag.value)
    } else {
      const filters: Record<string, string> = {}
      if (filterCategory.value) filters.category_id = filterCategory.value
      if (filterStatus.value) filters.status = filterStatus.value
      await productStore.fetchProducts(filters)
    }
    searchResults.value = null
    await resolveImagePaths(productStore.products)
  } finally {
    loading.value = false
  }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    if (searchQuery.value.trim()) {
      searchResults.value = await productStore.searchProducts(searchQuery.value.trim())
    } else {
      searchResults.value = null
    }
  }, 300)
}

async function handleDelete(id: string) {
  try {
    await productStore.deleteProduct(id)
    // Refresh display
    if (searchResults.value) {
      searchResults.value = searchResults.value.filter((p) => p.id !== id)
    }
  } catch {
    // Error handled by IPC
  }
}

onMounted(async () => {
  await categoryStore.fetchCategories()
  allTags.value = await window.api.tagList()
  // Check for category filter from query params
  if (route.query.category) {
    filterCategory.value = route.query.category as string
  }
  await loadProducts()
})

watch(() => route.query.category, (val) => {
  if (val) {
    filterCategory.value = val as string
    loadProducts()
  }
})
</script>

<style lang="scss" scoped>
.page-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-bottom: var(--space-md);
}

.filter-card {
  margin-bottom: 0;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.filter-search {
  flex: 1;
}

.view-toggle {
  flex-shrink: 0;
}

.product-cards {
  .product-card {
    cursor: pointer;
    transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    overflow: hidden;

    &:hover {
      transform: translateY(-2px);
    }

    .card-image {
      height: 160px;
      margin: -20px -20px 12px -20px;
      overflow: hidden;
      background-color: var(--color-bg-muted);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .card-image-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--color-text-tertiary);
      }
    }

    .card-code {
      font-size: var(--font-size-caption);
      color: var(--color-text-tertiary);
      margin-bottom: var(--space-xs);
    }

    .card-name {
      font-size: var(--font-size-body);
      font-weight: var(--font-weight-semibold);
      margin-bottom: var(--space-xs);
    }

    .card-color {
      font-size: var(--font-size-caption);
      color: var(--color-text-secondary);
      margin-bottom: var(--space-sm);

      .color-label {
        color: var(--color-text-tertiary);
      }
    }

    .card-meta {
      display: flex;
      gap: var(--space-sm);
    }
  }
}
</style>
