<template>
  <div class="home-view">
    <!-- Row 1: 核心统计 -->
    <div class="stats-grid">
      <div class="stat-card" v-for="card in coreStats" :key="card.label">
        <div class="stat-icon" :style="{ background: card.bg }">
          <el-icon :size="24" :color="card.color"><component :is="card.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </div>
      </div>
    </div>

    <!-- Row 2: 运营摘要 -->
    <div class="stats-grid stats-grid--4">
      <div class="stat-card" v-for="card in opsStats" :key="card.label">
        <div class="stat-icon" :style="{ background: card.bg }">
          <el-icon :size="24" :color="card.color"><component :is="card.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <div class="stat-value" :style="card.valueStyle">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </div>
      </div>
    </div>

    <!-- Row 3: 库存预警 + 快速操作 -->
    <div class="home-panels">
      <!-- 库存预警 -->
      <div class="panel-card">
        <div class="panel-header">
          <span class="panel-title">
            <el-icon :size="16"><WarningFilled /></el-icon> 库存预警
          </span>
          <el-button text type="primary" size="small" @click="router.push('/inventory')">查看全部</el-button>
        </div>
        <div class="alert-grid" v-if="alertItems.length">
          <div class="alert-item" v-for="a in alertItems.slice(0, 6)" :key="a.key"
            :class="{ 'is-critical': a.qty <= 0 }">
            <span class="alert-name">{{ a.name }}</span>
            <span class="alert-qty" :class="a.qty <= 0 ? 'text-danger' : 'text-warning'">
              {{ a.qty <= 0 ? '缺货' : a.qty }}
            </span>
          </div>
        </div>
        <el-empty v-else description="暂无库存预警" :image-size="48" />
      </div>

      <!-- 待处理事务 -->
      <div class="panel-card">
        <div class="panel-header">
          <span class="panel-title">
            <el-icon :size="16"><Clock /></el-icon> 待处理事务
          </span>
        </div>
        <div class="todo-list" v-if="todoItems.length">
          <div class="todo-item" v-for="t in todoItems" :key="t.text" @click="t.link ? router.push(t.link) : null">
            <el-tag :type="t.tagType" size="small">{{ t.tag }}</el-tag>
            <span>{{ t.text }}</span>
            <span class="todo-count" v-if="t.count > 0">{{ t.count }}</span>
          </div>
        </div>
        <el-empty v-else description="暂无待处理事务" :image-size="48" />
      </div>
    </div>

    <!-- 近期销售订单 -->
    <div class="panel-card">
      <div class="panel-header">
        <span class="panel-title">
          <el-icon :size="16"><Sell /></el-icon> 近期销售订单
        </span>
        <el-button text type="primary" size="small" @click="router.push('/sales-orders')">查看全部</el-button>
      </div>
      <el-table :data="recentOrders" stripe size="small" empty-text="暂无销售订单" style="width: 100%">
        <el-table-column prop="order_no" label="订单号" width="160" />
        <el-table-column label="客户" min-width="140">
          <template #default="{ row }">{{ getCustomerName(row.customer_id) }}</template>
        </el-table-column>
        <el-table-column label="金额" width="120">
          <template #default="{ row }">¥{{ (row.total_amount || 0).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="orderStatusTag(row.order_status)" size="small">{{ orderStatusLabel(row.order_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="order_date" label="下单日期" width="100" />
        <el-table-column prop="delivery_date" label="交期" width="100" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="router.push('/sales-orders')">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useProductStore } from '../stores/product.store'
import { useInventoryStore } from '../stores/inventory.store'
import { useCustomerStore } from '../stores/partner.store'
import { useSupplierStore } from '../stores/partner.store'
import { useSalesOrderStore } from '../stores/order.store'
import { useDeliveryStore } from '../stores/order.store'
import { useFinanceStore } from '../stores/order.store'
import type { DashboardStats, SalesOrder } from '../../preload/index.d'
import {
  Goods, Document, User, Van, Sell, Ship, Money, WarningFilled, Clock, DataAnalysis
} from '@element-plus/icons-vue'

const router = useRouter()
const productStore = useProductStore()
const inventoryStore = useInventoryStore()
const customerStore = useCustomerStore()
const supplierStore = useSupplierStore()
const salesOrderStore = useSalesOrderStore()
const deliveryStore = useDeliveryStore()
const financeStore = useFinanceStore()

const baseStats = ref<DashboardStats>({ totalProducts: 0, totalDocuments: 0, recentUpdates: 0, missingDocs: 0 })
const customerCount = ref(0)
const supplierCount = ref(0)
const orderCount = ref(0)
const pendingDelivery = ref(0)
const receivable = ref(0)
const payable = ref(0)
const recentOrders = ref<SalesOrder[]>([])
const totalAlerts = ref(0)
const alertItems = ref<Array<{ key: string; name: string; qty: number; type: string }>>([])

const orderStatusMap: Record<string, string> = {
  draft: '草稿', confirmed: '已确认', in_production: '生产中', partially_delivered: '部分发货',
  completed: '已完成', cancelled: '已取消'
}
const orderStatusTagMap: Record<string, string> = {
  draft: 'info', confirmed: '', in_production: 'warning', partially_delivered: 'warning',
  completed: 'success', cancelled: 'danger'
}
function orderStatusLabel(s: string) { return orderStatusMap[s] || s }
function orderStatusTag(s: string) { return orderStatusTagMap[s] || 'info' as const }
function getCustomerName(id: string) {
  return customerStore.customers.find(c => c.id === id)?.customer_name || ''
}

const iconGoods = Goods; const iconDoc = Document; const iconUser = User; const iconVan = Van
const iconSell = Sell; const iconShip = Ship; const iconMoney = Money; const iconWarning = WarningFilled

const coreStats = computed(() => [
  { label: '产品总数', value: baseStats.value.totalProducts, icon: iconGoods, color: 'var(--color-primary)', bg: 'var(--color-primary-bg)' },
  { label: '文档总数', value: baseStats.value.totalDocuments, icon: iconDoc, color: 'var(--color-success)', bg: 'var(--color-success-bg)' },
  { label: '客户数量', value: customerCount.value, icon: iconUser, color: '#7C6FF7', bg: 'rgba(124,111,247,0.12)' },
  { label: '供应商数', value: supplierCount.value, icon: iconVan, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
])

const opsStats = computed(() => [
  { label: '销售订单', value: orderCount.value, icon: iconSell, color: 'var(--color-primary)', bg: 'var(--color-primary-bg)' },
  { label: '待发货', value: pendingDelivery.value, icon: iconShip, color: 'var(--color-warning)', bg: 'var(--color-warning-bg)', valueStyle: pendingDelivery.value > 0 ? 'color: var(--color-warning)' : '' },
  { label: '应收账款', value: `¥${(receivable.value || 0).toLocaleString()}`, icon: iconMoney, color: receivable.value > 0 ? 'var(--color-danger)' : 'var(--color-success)', bg: receivable.value > 0 ? 'var(--color-danger-bg)' : 'var(--color-success-bg)' },
  { label: '应付账款', value: `¥${(payable.value || 0).toLocaleString()}`, icon: iconMoney, color: payable.value > 0 ? 'var(--color-warning)' : 'var(--color-success)', bg: payable.value > 0 ? 'var(--color-warning-bg)' : 'var(--color-success-bg)' },
])

const todoItems = computed(() => {
  const items: Array<{ tag: string; tagType: string; text: string; count: number; link: string }> = []
  // Pending deliveries
  if (pendingDelivery.value > 0) {
    items.push({ tag: '发货', tagType: 'warning', text: '待发货订单', count: pendingDelivery.value, link: '/deliveries' })
  }
  // Missing required docs
  if (baseStats.value.missingDocs > 0) {
    items.push({ tag: '文档', tagType: 'danger', text: '缺失必填文档', count: baseStats.value.missingDocs, link: '/products' })
  }
  // Low stock alerts
  if (totalAlerts.value > 0) {
    items.push({ tag: '库存', tagType: 'danger', text: '库存预警项', count: totalAlerts.value, link: '/inventory' })
  }
  // Orders in production
  const inProduction = recentOrders.value.filter(o => o.order_status === 'in_production' || o.order_status === 'confirmed')
  if (inProduction.length > 0) {
    items.push({ tag: '生产', tagType: '', text: '生产中订单', count: inProduction.length, link: '/sales-dashboard' })
  }
  // Pending payments
  if (receivable.value > 0) {
    items.push({ tag: '收款', tagType: 'danger', text: '待收款金额', count: 0, link: '/finance' })
  }
  return items
})

onMounted(async () => {
  try {
    const [s, customers, suppliers, orders, deliveries, fin, alerts] = await Promise.all([
      window.api.statsGet(),
      customerStore.fetchCustomers(),
      supplierStore.fetchSuppliers(),
      salesOrderStore.fetchOrders(),
      deliveryStore.fetchDeliveries(),
      financeStore.fetchDashboard(),
      inventoryStore.fetchAlerts()
    ])
    baseStats.value = s
    customerCount.value = customers.length
    supplierCount.value = suppliers.length
    orderCount.value = orders.length || salesOrderStore.orders.length
    pendingDelivery.value = salesOrderStore.orders.filter(o =>
      o.order_status === 'confirmed' || o.order_status === 'in_production' || o.order_status === 'partially_delivered'
    ).length
    receivable.value = fin?.totalReceivable || 0
    payable.value = fin?.totalPayable || 0
    recentOrders.value = (salesOrderStore.orders || []).slice(0, 5)

    // Build alert items from inventory alerts
    const a = alerts || inventoryStore.alerts
    if (a) {
      const items: typeof alertItems.value = []
      for (const f of (a.finished || [])) {
        items.push({ key: `fin-${f.productId}`, name: `成品 #${f.productId?.substring(0, 8)}`, qty: f.qty, type: 'finished' })
      }
      for (const p of (a.panels || [])) {
        items.push({ key: `pnl-${p.panelCode}`, name: `板件 ${p.panelCode}`, qty: p.qty, type: 'panel' })
      }
      for (const h of (a.hardware || [])) {
        items.push({ key: `hw-${h.hardwareCode}`, name: `五金 ${h.hardwareCode}`, qty: h.qty, type: 'hardware' })
      }
      alertItems.value = items
      totalAlerts.value = items.length
    }
  } catch { /* silently handle */ }
})
</script>

<style lang="scss" scoped>
.home-view {
  max-width: 1400px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-md);

  &--4 {
    grid-template-columns: repeat(4, 1fr);
  }
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  transition: box-shadow var(--transition-fast);

  &:hover {
    box-shadow: var(--shadow-md);
  }

  .stat-icon {
    width: 48px;
    height: 48px;
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .stat-body {
    min-width: 0;
  }

  .stat-value {
    font-size: var(--font-size-h1);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    line-height: 1.2;
  }

  .stat-label {
    font-size: var(--font-size-caption);
    color: var(--color-text-tertiary);
    margin-top: 2px;
  }
}

.home-panels {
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
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--color-border-subtle);
}

.panel-title {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.alert-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.alert-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-sm) var(--space-md);
  background: var(--color-bg-muted);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-warning);

  &.is-critical {
    border-left-color: var(--color-danger);
  }

  .alert-name {
    font-size: var(--font-size-caption);
    color: var(--color-text-secondary);
  }

  .alert-qty {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-semibold);
  }
}

.text-warning { color: var(--color-warning); }
.text-danger { color: var(--color-danger); }

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: var(--font-size-body);
  color: var(--color-text-secondary);
  transition: background var(--transition-fast);

  &:hover {
    background: var(--color-bg-muted);
  }

  .todo-count {
    margin-left: auto;
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    background: var(--color-bg-muted);
    padding: 0 8px;
    border-radius: 10px;
    font-size: var(--font-size-caption);
  }
}
</style>
