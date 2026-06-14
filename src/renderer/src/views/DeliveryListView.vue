<template>
  <div class="delivery-view">
    <div class="page-header">
      <h2>发货管理</h2>
    </div>

    <el-card shadow="never">
      <el-table :data="deliveryStore.deliveries" stripe empty-text="暂无发货记录">
        <el-table-column prop="delivery_no" label="发货单号" width="160" />
        <el-table-column label="关联订单" width="160">
          <template #default="{ row }">{{ row.sales_order_id?.toString().substring(0, 8) }}...</template>
        </el-table-column>
        <el-table-column prop="delivery_date" label="发货日期" width="110" />
        <el-table-column label="发货状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.delivery_status)" size="small">{{ statusLabel(row.delivery_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="logistics_company" label="物流公司" width="110" />
        <el-table-column prop="tracking_no" label="运单号" width="150" />
        <el-table-column label="运费" width="100">
          <template #default="{ row }">¥{{ (row.freight_amount || 0).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column prop="notes" label="备注" min-width="150" />
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showItems(row)">明细</el-button>
            <el-button v-if="row.delivery_status === 'pending'" text size="small" type="primary" @click="confirmDelivery(row.id)">确认发货</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Delivery Items Dialog -->
    <el-dialog v-model="itemsVisible" :title="`发货明细 - ${currentDelivery?.delivery_no}`" width="600px">
      <el-table :data="deliveryItems" stripe size="small">
        <el-table-column label="产品" min-width="200">
          <template #default="{ row }">{{ getProductNameByItem(row.order_item_id) }}</template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column label="仓库" width="120">
          <template #default="{ row }">{{ getWarehouseName(row.warehouse_id) }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useDeliveryStore } from '../stores/order.store'
import { useProductStore } from '../stores/product.store'
import { useInventoryStore } from '../stores/inventory.store'
import type { DeliveryOrder } from '../../preload/index.d'
import { ElMessage } from 'element-plus'

const deliveryStore = useDeliveryStore()
const productStore = useProductStore()
const inventoryStore = useInventoryStore()

const itemsVisible = ref(false)
const currentDelivery = ref<DeliveryOrder | null>(null)
const deliveryItems = ref<Array<{ id: string; order_item_id: string; quantity: number; warehouse_id: string }>>([])

const statusMap: Record<string, string> = { pending: '待发货', shipped: '已发货', delivered: '已签收', cancelled: '已取消' }
const statusTagMap: Record<string, string> = { pending: 'warning', shipped: '', delivered: 'success', cancelled: 'danger' }
function statusLabel(s: string) { return statusMap[s] || s }
function statusTag(s: string) { return statusTagMap[s] || 'info' as const }

function getWarehouseName(id: string) {
  return inventoryStore.warehouses.find(w => w.id === id)?.name || ''
}
function getProductNameByItem(itemId: string) {
  // We don't have direct access to product names from delivery items without fetching the order items
  return itemId?.substring(0, 8) || ''
}

async function showItems(d: DeliveryOrder) {
  currentDelivery.value = d
  deliveryItems.value = await deliveryStore.getItems(d.id)
  itemsVisible.value = true
}

async function confirmDelivery(id: string) {
  try {
    await deliveryStore.updateStatus(id, 'shipped')
    ElMessage.success('已确认发货')
    await deliveryStore.fetchDeliveries()
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
}

onMounted(async () => {
  await Promise.all([deliveryStore.fetchDeliveries(), inventoryStore.fetchWarehouses()])
})
</script>

<style lang="scss" scoped>
.page-header { margin-bottom: var(--space-md); }
.page-header h2 { font-size: var(--font-size-h1); font-weight: var(--font-weight-semibold); margin: 0; }
</style>
