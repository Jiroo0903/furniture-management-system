<template>
  <div class="production-dashboard">
    <div class="page-header">
      <h2>生产看板</h2>
    </div>

    <!-- Production Stats -->
    <div class="stats-grid">
      <div class="stat-card" v-for="s in productionStats" :key="s.label">
        <div class="stat-icon" :style="{ background: s.bg }">
          <el-icon :size="22" :color="s.color"><component :is="s.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <div class="stat-value" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>
    </div>

    <div class="dashboard-grid">
      <!-- Production Orders -->
      <div class="panel-card panel-card--wide">
        <div class="panel-header">
          <span class="panel-title"><el-icon :size="16"><DataAnalysis /></el-icon> 生产订单追踪</span>
          <div class="legend">
            <span class="legend-dot" style="background:#67C23A"></span>正常
            <span class="legend-dot" style="background:#E6A23C"></span>注意
            <span class="legend-dot" style="background:#F56C6C"></span>紧急
          </div>
        </div>
        <el-table :data="productionOrders" stripe size="small" empty-text="暂无生产中的订单">
          <el-table-column prop="order_no" label="订单号" width="150" />
          <el-table-column label="客户" min-width="130">
            <template #default="{ row }">{{ getCustomerName(row.customer_id) }}</template>
          </el-table-column>
          <el-table-column label="金额" width="100">
            <template #default="{ row }">¥{{ (row.total_amount || 0).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="交期" width="100">
            <template #default="{ row }">
              <span :class="{ 'text-danger': isOverdue(row.delivery_date) }">{{ row.delivery_date || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="进度" width="200">
            <template #default="{ row }">
              <div class="progress-cell">
                <el-progress :percentage="getProgress(row.order_status)" :status="getProgressStatus(row)" :stroke-width="16" />
                <span class="progress-text">{{ statusLabel(row.order_status) }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-button text type="primary" size="small" @click="router.push('/mrp')">物料检查</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- Material Readiness -->
      <div class="panel-card">
        <div class="panel-header">
          <span class="panel-title"><el-icon :size="16"><Box /></el-icon> 物料齐套状态</span>
          <el-button text type="primary" size="small" @click="router.push('/mrp')">MRP运算</el-button>
        </div>
        <div class="readiness-list" v-if="materialSummary.length">
          <div class="readiness-item" v-for="m in materialSummary" :key="m.productId">
            <div class="readiness-header">
              <span class="readiness-product">{{ m.productCode }}</span>
              <el-tag :type="m.complete ? 'success' : m.shortfall > 0 ? 'danger' : 'warning'" size="small">
                {{ m.complete ? '齐套' : `缺 ${m.shortfall} 类` }}
              </el-tag>
            </div>
            <div class="readiness-detail" v-if="m.panels?.length || m.hardware?.length">
              <span class="readiness-cat">板件 {{ m.panelReady }}/{{ m.panels?.length }}</span>
              <span class="readiness-cat">五金 {{ m.hwReady }}/{{ m.hardware?.length }}</span>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无产品BOM数据" :image-size="48" />
      </div>
    </div>

    <!-- Recent Stock Movements -->
    <div class="panel-card">
      <div class="panel-header">
        <span class="panel-title"><el-icon :size="16"><Clock /></el-icon> 近期出入库记录</span>
      </div>
      <el-table :data="recentTransactions" stripe size="small" empty-text="暂无记录">
        <el-table-column prop="transaction_no" label="单号" width="160" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="row.transaction_type === 'stock_in' ? 'success' : 'warning'" size="small">
              {{ row.transaction_type === 'stock_in' ? '入库' : '出库' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="关联" width="100">
          <template #default="{ row }">{{ row.reference_type || '-' }}</template>
        </el-table-column>
        <el-table-column prop="notes" label="备注" min-width="180" />
        <el-table-column prop="created_at" label="时间" width="160" />
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSalesOrderStore } from '../stores/order.store'
import { useCustomerStore } from '../stores/partner.store'
import { useProductStore } from '../stores/product.store'
import type { SalesOrder, StockTransaction } from '../../preload/index.d'
import { DataAnalysis, Box, Clock, Sell, Loading, Finished } from '@element-plus/icons-vue'

const router = useRouter()
const orderStore = useSalesOrderStore()
const customerStore = useCustomerStore()
const productStore = useProductStore()

const productionOrders = ref<SalesOrder[]>([])
const transactions = ref<StockTransaction[]>([])
const materialSummary = ref<Array<{ productId: string; productCode: string; complete: boolean; shortfall: number; panelReady: number; hwReady: number; panels: unknown[]; hardware: unknown[] }>>([])

const statusMap: Record<string, string> = {
  draft: '草稿', confirmed: '已确认', in_production: '生产中', partially_delivered: '部分发货',
  completed: '已完成', cancelled: '已取消'
}
function statusLabel(s: string) { return statusMap[s] || s }

const productionStats = computed(() => {
  const inProd = productionOrders.value.filter(o => o.order_status === 'in_production')
  const overdue = productionOrders.value.filter(o => o.delivery_date && o.delivery_date < new Date().toISOString().slice(0, 10))
  const ready = materialSummary.value.filter(m => m.complete).length
  return [
    { label: '生产中', value: inProd.length, icon: Loading, color: 'var(--color-primary)', bg: 'var(--color-primary-bg)' },
    { label: '已确认待排产', value: productionOrders.value.filter(o => o.order_status === 'confirmed').length, icon: Clock, color: '#7C6FF7', bg: 'rgba(124,111,247,0.12)' },
    { label: '物料齐套', value: `${ready}/${materialSummary.value.length || '-'}`, icon: Box, color: 'var(--color-success)', bg: 'var(--color-success-bg)' },
    { label: '交期逾期', value: overdue.length, icon: Finished, color: overdue.length > 0 ? 'var(--color-danger)' : 'var(--color-success)', bg: overdue.length > 0 ? 'var(--color-danger-bg)' : 'var(--color-success-bg)' },
  ]
})

function getCustomerName(id: string) {
  return customerStore.customers.find(c => c.id === id)?.customer_name || ''
}
function isOverdue(date: string | null) {
  return date ? date < new Date().toISOString().slice(0, 10) : false
}
function getProgress(status: string) {
  const map: Record<string, number> = {
    draft: 10, confirmed: 25, in_production: 50, partially_delivered: 75, completed: 100, cancelled: 0
  }
  return map[status] || 0
}
function getProgressStatus(order: SalesOrder) {
  if (order.delivery_date && isOverdue(order.delivery_date) && order.order_status !== 'completed') return 'exception'
  if (order.order_status === 'completed') return 'success'
  return ''
}

async function loadMaterialSummary() {
  try {
    const products = productStore.products
    // Check MRP for first 5 products to give overview
    const results = []
    for (const p of products.slice(0, 8)) {
      try {
        const r = await window.api.mrpCalculate(p.id, 100)
        if (r) {
          const panelReady = (r.panels || []).filter(pl => pl.toOrder === 0).length
          const hwReady = (r.hardware || []).filter(h => h.toOrder === 0).length
          results.push({
            productId: r.productId,
            productCode: r.productCode,
            complete: r.shortfall === 0,
            shortfall: r.shortfall,
            panelReady,
            hwReady,
            panels: r.panels || [],
            hardware: r.hardware || []
          })
        }
      } catch { /* skip */ }
    }
    materialSummary.value = results
  } catch { /* silently handle */ }
}

onMounted(async () => {
  try {
    await Promise.all([
      orderStore.fetchOrders(),
      customerStore.fetchCustomers(),
      productStore.fetchProducts()
    ])
    productionOrders.value = orderStore.orders.filter(o =>
      o.order_status === 'confirmed' || o.order_status === 'in_production' || o.order_status === 'partially_delivered'
    )
    try { transactions.value = await window.api.stockTransactionList(10) } catch { /* ok */ }
    await loadMaterialSummary()
  } catch { /* silently handle */ }
})
</script>

<style lang="scss" scoped>
.page-header {
  margin-bottom: var(--space-md);
  h2 { font-size: var(--font-size-h1); font-weight: var(--font-weight-semibold); margin: 0; }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  .stat-icon {
    width: 48px; height: 48px; border-radius: var(--radius-md);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .stat-value { font-size: var(--font-size-h1); font-weight: var(--font-weight-bold); }
  .stat-label { font-size: var(--font-size-caption); color: var(--color-text-tertiary); margin-top: 2px; }
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.panel-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  margin-bottom: var(--space-md);
  &--wide { grid-column: 1 / -1; }
}

.panel-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: var(--space-md); padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--color-border-subtle);
}

.panel-title {
  font-size: var(--font-size-body); font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary); display: flex; align-items: center; gap: var(--space-sm);
}

.legend { display: flex; gap: var(--space-md); font-size: var(--font-size-caption); color: var(--color-text-tertiary); align-items: center; }
.legend-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

.progress-cell { display: flex; align-items: center; gap: var(--space-sm); }
.progress-text { font-size: var(--font-size-caption); color: var(--color-text-secondary); white-space: nowrap; }

.readiness-list { display: flex; flex-direction: column; gap: var(--space-sm); }
.readiness-item {
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
}
.readiness-header { display: flex; justify-content: space-between; align-items: center; }
.readiness-product { font-size: var(--font-size-body); font-weight: var(--font-weight-medium); color: var(--color-text-primary); }
.readiness-detail { display: flex; gap: var(--space-lg); margin-top: var(--space-xs); }
.readiness-cat { font-size: var(--font-size-caption); color: var(--color-text-tertiary); }

.text-danger { color: var(--color-danger); }
</style>
