<template>
  <div class="sales-dashboard">
    <div class="page-header">
      <h2>销售运营看板</h2>
      <el-radio-group v-model="viewMode" size="small">
        <el-radio-button value="kanban">看板视图</el-radio-button>
        <el-radio-button value="chart">统计图表</el-radio-button>
      </el-radio-group>
    </div>

    <!-- Summary Stats -->
    <div class="summary-row">
      <div class="summary-card" v-for="s in summaryCards" :key="s.label">
        <div class="summary-label">{{ s.label }}</div>
        <div class="summary-value" :style="{ color: s.color }">{{ s.value }}</div>
        <div class="summary-sub">{{ s.sub }}</div>
      </div>
    </div>

    <!-- Kanban View -->
    <div v-if="viewMode === 'kanban'" class="kanban-board">
      <div class="kanban-col" v-for="col in kanbanColumns" :key="col.status">
        <div class="kanban-col-header" :style="{ borderTopColor: col.color }">
          <span>{{ col.label }}</span>
          <el-tag :type="col.tagType" size="small">{{ col.orders.length }}</el-tag>
        </div>
        <div class="kanban-col-body">
          <div class="kanban-card" v-for="order in col.orders" :key="order.id"
            @click="router.push('/sales-orders')">
            <div class="kanban-card-no">{{ order.order_no }}</div>
            <div class="kanban-card-customer">{{ getCustomerName(order.customer_id) }}</div>
            <div class="kanban-card-amount">¥{{ (order.total_amount || 0).toLocaleString() }}</div>
            <div class="kanban-card-footer">
              <span class="kanban-card-date">{{ order.order_date }}</span>
              <el-tag v-if="order.payment_status === 'paid'" type="success" size="small">已收款</el-tag>
              <el-tag v-else-if="order.payment_status === 'partial'" type="warning" size="small">部分</el-tag>
              <span v-else class="pay-pending">待收款</span>
            </div>
          </div>
          <el-empty v-if="!col.orders.length" description="暂无" :image-size="36" />
        </div>
      </div>
    </div>

    <!-- Chart View -->
    <div v-else class="chart-view">
      <div class="panel-card">
        <div class="panel-header"><span>月度销售额 (近6个月)</span></div>
        <div class="bar-chart">
          <div class="bar-col" v-for="m in monthlyData" :key="m.month">
            <div class="bar-value">¥{{ (m.total / 10000).toFixed(1) }}万</div>
            <div class="bar-track">
              <div class="bar-fill" :style="{ height: m.pct + '%' }"></div>
            </div>
            <div class="bar-label">{{ m.month }}</div>
          </div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="panel-card">
          <div class="panel-header"><span>客户排行 (Top 5)</span></div>
          <div class="rank-list">
            <div class="rank-item" v-for="(c, idx) in topCustomers" :key="c.customerId">
              <span class="rank-num" :class="idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? 'bronze' : ''">{{ idx + 1 }}</span>
              <span class="rank-name">{{ c.name }}</span>
              <span class="rank-value">¥{{ c.total.toLocaleString() }}</span>
            </div>
            <el-empty v-if="!topCustomers.length" description="暂无数据" :image-size="48" />
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-header"><span>待发货订单</span></div>
          <div class="pending-list">
            <div class="pending-item" v-for="d in pendingDeliveries" :key="d.id">
              <span class="pending-no">{{ d.order_no }}</span>
              <span class="pending-customer">{{ getCustomerName(d.customer_id) }}</span>
              <el-tag v-if="d.delivery_date" size="small" :type="isOverdue(d.delivery_date) ? 'danger' : ''">
                {{ d.delivery_date }}
              </el-tag>
            </div>
            <el-empty v-if="!pendingDeliveries.length" description="暂无待发货" :image-size="48" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSalesOrderStore } from '../stores/order.store'
import { useCustomerStore } from '../stores/partner.store'
import type { SalesOrder } from '../../preload/index.d'

const router = useRouter()
const orderStore = useSalesOrderStore()
const customerStore = useCustomerStore()

const viewMode = ref('kanban')
const orders = ref<SalesOrder[]>([])

const statusLabelMap: Record<string, string> = {
  draft: '草稿', confirmed: '已确认', in_production: '生产中', partially_delivered: '部分发货',
  completed: '已完成', cancelled: '已取消'
}
const statusColors: Record<string, string> = {
  draft: '#909399', confirmed: '#409EFF', in_production: '#E6A23C', partially_delivered: '#E6A23C',
  completed: '#67C23A', cancelled: '#F56C6C'
}
const statusTagTypes: Record<string, string> = {
  draft: 'info', confirmed: '', in_production: 'warning', partially_delivered: 'warning',
  completed: 'success', cancelled: 'danger'
}

const kanbanColumns = computed(() => {
  const statuses = ['draft', 'confirmed', 'in_production', 'partially_delivered', 'completed']
  return statuses.map(s => ({
    status: s,
    label: statusLabelMap[s],
    color: statusColors[s],
    tagType: statusTagTypes[s] as 'info' | 'warning' | 'success' | '' | 'danger',
    orders: orders.value.filter(o => o.order_status === s)
  }))
})

const pendingDeliveries = computed(() =>
  orders.value.filter(o =>
    o.order_status === 'confirmed' || o.order_status === 'in_production' || o.order_status === 'partially_delivered'
  )
)

const summaryCards = computed(() => {
  const total = orders.value.filter(o => o.order_status !== 'cancelled')
  const totalAmount = total.reduce((s, o) => s + (o.total_amount || 0), 0)
  const avgAmount = total.length ? totalAmount / total.length : 0
  return [
    { label: '总订单数', value: total.length, sub: `含 ${orders.value.length} 笔`, color: 'var(--color-primary)' },
    { label: '交易总额', value: `¥${totalAmount.toLocaleString()}`, sub: `均 ¥${avgAmount.toLocaleString()}`, color: 'var(--color-success)' },
    { label: '待处理', value: pendingDeliveries.value.length, sub: '待发货/生产中', color: 'var(--color-warning)' },
    { label: '已完成', value: orders.value.filter(o => o.order_status === 'completed').length, sub: `占比 ${total.length ? (orders.value.filter(o => o.order_status === 'completed').length / total.length * 100).toFixed(0) : 0}%`, color: 'var(--color-success)' },
  ]
})

const monthlyData = computed(() => {
  const months: Record<string, number> = {}
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    months[key] = 0
  }
  orders.value.forEach(o => {
    const key = o.order_date?.substring(0, 7)
    if (key && months[key] !== undefined) months[key] += (o.total_amount || 0)
  })
  const maxVal = Math.max(...Object.values(months), 1)
  return Object.entries(months).map(([month, total]) => ({
    month: month.substring(5),
    total,
    pct: Math.round((total / maxVal) * 100)
  }))
})

const topCustomers = computed(() => {
  const map: Record<string, { name: string; total: number }> = {}
  orders.value.forEach(o => {
    if (!map[o.customer_id]) {
      map[o.customer_id] = { name: getCustomerName(o.customer_id) || o.customer_id?.substring(0, 8), total: 0 }
    }
    map[o.customer_id].total += (o.total_amount || 0)
  })
  return Object.entries(map)
    .map(([customerId, v]) => ({ customerId, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)
})

function getCustomerName(id: string) {
  return customerStore.customers.find(c => c.id === id)?.customer_name || ''
}
function isOverdue(date: string) {
  return date < new Date().toISOString().slice(0, 10)
}

onMounted(async () => {
  await Promise.all([orderStore.fetchOrders(), customerStore.fetchCustomers()])
  orders.value = orderStore.orders
})
</script>

<style lang="scss" scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-md);
  h2 { font-size: var(--font-size-h1); font-weight: var(--font-weight-semibold); margin: 0; }
}

.summary-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}

.summary-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-md) var(--space-lg);
}

.summary-label { font-size: var(--font-size-caption); color: var(--color-text-tertiary); margin-bottom: var(--space-xs); }
.summary-value { font-size: var(--font-size-h1); font-weight: var(--font-weight-bold); }
.summary-sub { font-size: var(--font-size-caption); color: var(--color-text-tertiary); margin-top: 4px; }

// Kanban
.kanban-board {
  display: flex;
  gap: var(--space-md);
  overflow-x: auto;
  padding-bottom: var(--space-md);
}

.kanban-col {
  flex: 1;
  min-width: 220px;
  max-width: 300px;
  background: var(--color-bg-muted);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
}

.kanban-col-header {
  padding: var(--space-sm) var(--space-md);
  border-top: 3px solid;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  background: var(--color-bg-elevated);
}

.kanban-col-body {
  flex: 1;
  padding: var(--space-sm);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-height: 200px;
}

.kanban-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);
  padding: var(--space-sm) var(--space-md);
  cursor: pointer;
  transition: all var(--transition-fast);

  &:hover {
    box-shadow: var(--shadow-md);
    border-color: var(--color-primary);
  }
}

.kanban-card-no { font-size: var(--font-size-caption); color: var(--color-text-secondary); font-weight: var(--font-weight-medium); }
.kanban-card-customer { font-size: var(--font-size-body); color: var(--color-text-primary); margin: 2px 0; }
.kanban-card-amount { font-size: var(--font-size-h2); font-weight: var(--font-weight-semibold); color: var(--color-primary); }
.kanban-card-footer { display: flex; justify-content: space-between; align-items: center; margin-top: var(--space-xs); }
.kanban-card-date { font-size: var(--font-size-caption); color: var(--color-text-tertiary); }
.pay-pending { font-size: var(--font-size-caption); color: var(--color-danger); }

// Chart View
.chart-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.panel-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
}

.panel-header {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--color-border-subtle);
}

.bar-chart {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  gap: var(--space-lg);
  height: 200px;
  padding-top: var(--space-lg);
}

.bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  height: 100%;
}

.bar-value {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.bar-track {
  flex: 1;
  width: 48px;
  background: var(--color-bg-muted);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  display: flex;
  align-items: flex-end;
}

.bar-fill {
  width: 100%;
  background: var(--color-primary);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  transition: height var(--transition-normal);
  min-height: 4px;
}

.bar-label {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.chart-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.rank-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-md);
}

.rank-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-caption);
  font-weight: var(--font-weight-semibold);
  background: var(--color-bg-muted);
  color: var(--color-text-tertiary);

  &.gold { background: #FEF3C7; color: #D97706; }
  &.silver { background: #F1F5F9; color: #64748B; }
  &.bronze { background: #FFF7ED; color: #C2410C; }
}

.rank-name { flex: 1; font-size: var(--font-size-body); color: var(--color-text-primary); }
.rank-value { font-size: var(--font-size-body); font-weight: var(--font-weight-semibold); color: var(--color-text-primary); }

.pending-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.pending-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  &:hover { background: var(--color-bg-muted); }
}

.pending-no { font-size: var(--font-size-caption); color: var(--color-text-secondary); font-family: monospace; }
.pending-customer { flex: 1; font-size: var(--font-size-body); color: var(--color-text-primary); }
</style>
