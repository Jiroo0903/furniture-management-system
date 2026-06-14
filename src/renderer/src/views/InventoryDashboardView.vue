<template>
  <div class="inventory-dashboard">
    <div class="page-header">
      <h2>库存仪表盘</h2>
    </div>

    <!-- Key Stats -->
    <div class="stats-grid">
      <div class="stat-card" v-for="s in stockStats" :key="s.label">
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
      <!-- Warehouse Overview -->
      <div class="panel-card">
        <div class="panel-header">
          <span class="panel-title"><el-icon :size="16"><OfficeBuilding /></el-icon> 仓库总览</span>
        </div>
        <div class="warehouse-list" v-if="warehouses.length">
          <div class="warehouse-item" v-for="w in warehouseSummary" :key="w.id">
            <div class="wh-name">
              <el-tag :type="w.warehouse_type === 'finished' ? 'success' : w.warehouse_type === 'panel' ? '' : 'warning'" size="small">
                {{ typeLabel(w.warehouse_type) }}
              </el-tag>
              <span>{{ w.name }}</span>
            </div>
            <div class="wh-stats">
              <div class="wh-stat">
                <span class="wh-stat-val">{{ w.itemCount }}</span>
                <span class="wh-stat-label">SKU</span>
              </div>
              <div class="wh-stat">
                <span class="wh-stat-val">{{ w.totalQty }}</span>
                <span class="wh-stat-label">总量</span>
              </div>
              <div class="wh-stat" :class="{ 'has-alert': w.alertCount > 0 }">
                <span class="wh-stat-val" :style="{ color: w.alertCount > 0 ? 'var(--color-danger)' : '' }">{{ w.alertCount }}</span>
                <span class="wh-stat-label">预警</span>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无仓库" :image-size="48" />
      </div>

      <!-- Alert Center -->
      <div class="panel-card">
        <div class="panel-header">
          <span class="panel-title">
            <el-icon :size="16"><WarningFilled /></el-icon> 预警中心
          </span>
          <el-tag v-if="alertTotal > 0" type="danger" size="small">{{ alertTotal }} 项</el-tag>
        </div>
        <div class="alert-list" v-if="alertDetails.length">
          <div class="alert-row" v-for="a in alertDetails.slice(0, 8)" :key="a.key"
            :class="a.severity === 'critical' ? 'alert-critical' : 'alert-warning'">
            <span class="alert-type-tag">{{ a.type }}</span>
            <span class="alert-item-name">{{ a.name }}</span>
            <span class="alert-stock">{{ a.qty }}</span>
            <span class="alert-safety">/ {{ a.safety }}</span>
          </div>
        </div>
        <el-empty v-else description="库存状况良好" :image-size="48">
          <template #image><el-icon :size="48" color="var(--color-success)"><SuccessFilled /></el-icon></template>
        </el-empty>
      </div>
    </div>

    <!-- Recent Transactions -->
    <div class="panel-card">
      <div class="panel-header">
        <span class="panel-title"><el-icon :size="16"><List /></el-icon> 近期出入库</span>
        <el-button text type="primary" size="small" @click="router.push('/inventory')">全部记录</el-button>
      </div>
      <el-table :data="recentTx" stripe size="small" empty-text="暂无出入库记录">
        <el-table-column prop="transaction_no" label="单号" width="170" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="row.transaction_type === 'stock_in' ? 'success' : 'warning'" size="small">
              {{ row.transaction_type === 'stock_in' ? '入库' : '出库' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="仓库" width="100">
          <template #default="{ row }">{{ getWarehouseName(row.warehouse_id) }}</template>
        </el-table-column>
        <el-table-column label="关联" width="100">
          <template #default="{ row }">{{ refTypeLabel(row.reference_type) || '-' }}</template>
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
import { useInventoryStore } from '../stores/inventory.store'
import { useProductStore } from '../stores/product.store'
import type { StockTransaction, Warehouse } from '../../preload/index.d'
import { OfficeBuilding, WarningFilled, SuccessFilled, List, Box, Goods, ShoppingCart } from '@element-plus/icons-vue'

const router = useRouter()
const inventoryStore = useInventoryStore()
const productStore = useProductStore()

const warehouses = ref<Warehouse[]>([])
const recentTx = ref<StockTransaction[]>([])
const alertDetails = ref<Array<{ key: string; type: string; name: string; qty: number; safety: number; severity: string }>>([])

const typeLabels: Record<string, string> = {
  finished: '成品', panel: '板件', hardware: '五金', return: '退货'
}
function typeLabel(t: string) { return typeLabels[t] || t }
function refTypeLabel(t: string | null) {
  const map: Record<string, string> = { sales_order: '销售', purchase_order: '采购', production: '生产' }
  return t ? map[t] || t : null
}
function getWarehouseName(id: string) {
  return warehouses.value.find(w => w.id === id)?.name || ''
}

const warehouseSummary = computed(() => {
  return warehouses.value.map(w => {
    let itemCount = 0; let totalQty = 0; let alertCount = 0
    if (w.warehouse_type === 'finished') {
      const items = inventoryStore.finishedGoods.filter(f => f.warehouse_id === w.id)
      itemCount = items.length
      totalQty = items.reduce((s, f) => s + f.quantity, 0)
      alertCount = items.filter(f => (f.quantity - f.locked_quantity) <= f.safety_stock).length
    } else if (w.warehouse_type === 'panel') {
      const items = inventoryStore.panels.filter(p => p.warehouse_id === w.id)
      itemCount = items.length
      totalQty = items.reduce((s, p) => s + p.quantity, 0)
      alertCount = items.filter(p => p.quantity <= p.safety_stock).length
    } else if (w.warehouse_type === 'hardware') {
      const items = inventoryStore.hardware.filter(h => h.warehouse_id === w.id)
      itemCount = items.length
      totalQty = items.reduce((s, h) => s + h.quantity, 0)
      alertCount = items.filter(h => h.quantity <= h.safety_stock).length
    }
    return { ...w, itemCount, totalQty, alertCount }
  })
})

const alertTotal = computed(() => alertDetails.value.length)

const stockStats = computed(() => {
  let totalFinished = 0; let totalPanel = 0; let totalHw = 0
  inventoryStore.finishedGoods.forEach(f => { totalFinished += f.quantity })
  inventoryStore.panels.forEach(p => { totalPanel += p.quantity })
  inventoryStore.hardware.forEach(h => { totalHw += h.quantity })
  const alertCnt = alertTotal.value
  return [
    { label: '成品库存', value: totalFinished.toLocaleString(), icon: Goods, color: 'var(--color-primary)', bg: 'var(--color-primary-bg)' },
    { label: '板件库存', value: totalPanel.toLocaleString(), icon: Box, color: '#7C6FF7', bg: 'rgba(124,111,247,0.12)' },
    { label: '五金库存', value: totalHw.toLocaleString(), icon: ShoppingCart, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    { label: '库存预警', value: alertCnt, icon: WarningFilled, color: alertCnt > 0 ? 'var(--color-danger)' : 'var(--color-success)', bg: alertCnt > 0 ? 'var(--color-danger-bg)' : 'var(--color-success-bg)' },
  ]
})

function buildAlerts() {
  const alerts = inventoryStore.alerts
  if (!alerts) return
  const list: typeof alertDetails.value = []
  for (const a of (alerts.finished || [])) {
    const p = productStore.products.find(pr => pr.id === a.productId)
    list.push({
      key: `f-${a.productId}-${a.warehouseId}`,
      type: '成品',
      name: p ? `${p.product_code}` : a.productId?.substring(0, 8),
      qty: a.qty,
      safety: a.safetyStock,
      severity: a.qty <= 0 ? 'critical' : 'warning'
    })
  }
  for (const a of (alerts.panels || [])) {
    list.push({
      key: `p-${a.panelCode}`,
      type: '板件',
      name: a.panelCode,
      qty: a.qty,
      safety: a.safetyStock,
      severity: a.qty <= 0 ? 'critical' : 'warning'
    })
  }
  for (const a of (alerts.hardware || [])) {
    list.push({
      key: `h-${a.hardwareCode}`,
      type: '五金',
      name: a.hardwareCode,
      qty: a.qty,
      safety: a.safetyStock,
      severity: a.qty <= 0 ? 'critical' : 'warning'
    })
  }
  alertDetails.value = list
}

onMounted(async () => {
  try {
    await Promise.all([
      inventoryStore.fetchWarehouses(),
      inventoryStore.fetchAll(),
      inventoryStore.fetchAlerts(),
      productStore.fetchProducts()
    ])
    warehouses.value = inventoryStore.warehouses
    buildAlerts()
    try { recentTx.value = await window.api.stockTransactionList(8) } catch { /* ok */ }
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
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.panel-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  margin-bottom: var(--space-md);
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

.warehouse-list { display: flex; flex-direction: column; gap: var(--space-sm); }
.warehouse-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  &:hover { background: var(--color-bg-muted); }
}
.wh-name { display: flex; align-items: center; gap: var(--space-sm); font-size: var(--font-size-body); color: var(--color-text-primary); }
.wh-stats { display: flex; gap: var(--space-lg); }
.wh-stat { text-align: center; }
.wh-stat-val { font-size: var(--font-size-h2); font-weight: var(--font-weight-bold); color: var(--color-text-primary); }
.wh-stat-label { display: block; font-size: var(--font-size-caption); color: var(--color-text-tertiary); }

.alert-list { display: flex; flex-direction: column; gap: 2px; }
.alert-row {
  display: flex; align-items: center; gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-caption);
  border-left: 3px solid transparent;
  &.alert-warning { border-left-color: var(--color-warning); }
  &.alert-critical { border-left-color: var(--color-danger); background: var(--color-danger-bg); }
}
.alert-type-tag {
  font-size: 10px; padding: 0 6px; border-radius: 3px;
  background: var(--color-bg-muted); color: var(--color-text-tertiary); white-space: nowrap;
}
.alert-item-name { flex: 1; color: var(--color-text-secondary); }
.alert-stock { font-weight: var(--font-weight-semibold); }
.alert-safety { color: var(--color-text-tertiary); }
.alert-warning .alert-stock { color: var(--color-warning); }
.alert-critical .alert-stock { color: var(--color-danger); }
</style>
