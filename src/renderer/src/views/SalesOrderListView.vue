<template>
  <div class="sales-view">
    <div class="page-header">
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        新增订单
      </el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="orderStore.orders" v-loading="orderStore.loading" stripe
        empty-text="暂无销售订单">
        <el-table-column prop="order_no" label="订单号" width="160" />
        <el-table-column label="客户" min-width="150">
          <template #default="{ row }">{{ getCustomerName(row.customer_id) }}</template>
        </el-table-column>
        <el-table-column prop="order_date" label="下单日期" width="110" />
        <el-table-column prop="delivery_date" label="交期" width="110" />
        <el-table-column prop="total_amount" label="订单金额" width="120" sortable>
          <template #default="{ row }">¥{{ (row.total_amount || 0).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="订单状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.order_status)" size="small">{{ statusLabel(row.order_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="收款状态" width="100">
          <template #default="{ row }">
            <el-tag :type="payTag(row.payment_status)" size="small">{{ payLabel(row.payment_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showItemsDialog(row)">明细</el-button>
            <el-button text size="small" @click="showDeliveryDialog(row)">发货</el-button>
            <el-button v-if="row.order_status !== 'completed' && row.order_status !== 'cancelled'" text size="small" @click="advanceStatus(row)">推进</el-button>
            <el-popconfirm title="确定删除该订单？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Create/Edit Order Dialog -->
    <el-dialog v-model="dialogVisible" title="新增销售订单" width="550px">
      <el-form ref="dialogFormRef" :model="dialogForm" :rules="dialogRules" label-width="80px">
        <el-form-item label="客户" prop="customer_id">
          <el-select v-model="dialogForm.customer_id" filterable placeholder="选择客户">
            <el-option v-for="c in customers" :key="c.id" :label="`${c.customer_code} ${c.customer_name}`" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="下单日期" prop="order_date">
          <el-date-picker v-model="dialogForm.order_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="交期">
          <el-date-picker v-model="dialogForm.delivery_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="dialogForm.notes" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreate" :loading="saving">创建</el-button>
      </template>
    </el-dialog>

    <!-- Order Items Dialog -->
    <el-dialog v-model="itemsVisible" :title="`订单明细 - ${currentOrder?.order_no}`" width="700px">
      <div class="items-header">
        <el-button type="primary" size="small" @click="showAddItem">
          <el-icon><Plus /></el-icon>添加产品
        </el-button>
        <span class="items-total">合计：¥{{ itemsTotal.toLocaleString() }}</span>
      </div>
      <el-table :data="orderItems" stripe size="small" style="margin-top: 12px">
        <el-table-column label="产品" min-width="180">
          <template #default="{ row }">{{ getProductName(row.product_id) }}</template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column label="单价" width="110">
          <template #default="{ row }">¥{{ row.unit_price.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="折扣" width="70">
          <template #default="{ row }">{{ ((row.discount ?? 1) * 100).toFixed(0) }}%</template>
        </el-table-column>
        <el-table-column label="小计" width="110">
          <template #default="{ row }">¥{{ row.line_total.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column prop="delivered_quantity" label="已发" width="60" />
        <el-table-column label="操作" width="70">
          <template #default="{ row }">
            <el-button text type="danger" size="small" @click="handleRemoveItem(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Add Item Form -->
      <div v-if="addingItem" class="add-item-form">
        <el-select v-model="newItem.product_id" filterable placeholder="选择产品" style="width: 180px">
          <el-option v-for="p in products" :key="p.id" :label="`${p.product_code} ${p.product_name}`" :value="p.id" />
        </el-select>
        <el-input-number v-model="newItem.quantity" :min="1" placeholder="数量" style="width: 90px" />
        <el-input-number v-model="newItem.unit_price" :min="0" :precision="2" placeholder="单价" style="width: 120px" />
        <el-input-number v-model="newItem.discount" :min="0" :max="1" :step="0.05" :precision="2" placeholder="折扣" style="width: 90px" />
        <el-button type="primary" size="small" @click="confirmAddItem" :loading="addingItemSaving">确认</el-button>
        <el-button size="small" @click="addingItem = false">取消</el-button>
      </div>
    </el-dialog>

    <!-- Delivery Dialog -->
    <el-dialog v-model="deliveryVisible" title="创建发货单" width="500px">
      <el-form ref="deliveryFormRef" :model="deliveryForm" label-width="80px">
        <el-form-item label="发货日期" prop="delivery_date">
          <el-date-picker v-model="deliveryForm.delivery_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="物流公司">
          <el-input v-model="deliveryForm.logistics_company" placeholder="例如：顺丰速运" />
        </el-form-item>
        <el-form-item label="运单号">
          <el-input v-model="deliveryForm.tracking_no" />
        </el-form-item>
        <el-form-item label="运费">
          <el-input-number v-model="deliveryForm.freight_amount" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="选择仓库">
          <el-select v-model="deliveryForm.warehouse_id" filterable>
            <el-option v-for="w in finishedWarehouses" :key="w.id" :label="w.name" :value="w.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="deliveryForm.notes" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deliveryVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreateDelivery" :loading="deliverySaving">创建发货单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useSalesOrderStore, useDeliveryStore } from '../stores/order.store'
import { useCustomerStore } from '../stores/partner.store'
import { useProductStore } from '../stores/product.store'
import { useInventoryStore } from '../stores/inventory.store'
import type { SalesOrder, SalesOrderItem } from '../../preload/index.d'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const orderStore = useSalesOrderStore()
const deliveryStore = useDeliveryStore()
const customerStore = useCustomerStore()
const productStore = useProductStore()
const inventoryStore = useInventoryStore()

const dialogVisible = ref(false)
const dialogFormRef = ref<FormInstance>()
const saving = ref(false)
const itemsVisible = ref(false)
const currentOrder = ref<SalesOrder | null>(null)
const orderItems = ref<SalesOrderItem[]>([])
const addingItem = ref(false)
const addingItemSaving = ref(false)
const deliveryVisible = ref(false)
const deliveryFormRef = ref<FormInstance>()
const deliverySaving = ref(false)

const customers = computed(() => customerStore.customers)
const products = computed(() => productStore.products)
const finishedWarehouses = computed(() => inventoryStore.warehouses.filter(w => w.warehouse_type === 'finished'))

const dialogForm = reactive({
  customer_id: '', order_date: new Date().toISOString().slice(0, 10),
  delivery_date: '', notes: ''
})

const dialogRules: FormRules = {
  customer_id: [{ required: true, message: '请选择客户', trigger: 'change' }],
  order_date: [{ required: true, message: '请选择下单日期', trigger: 'change' }]
}

const newItem = reactive({ product_id: '', quantity: 1, unit_price: 0, discount: 1 })

const deliveryForm = reactive({
  delivery_date: new Date().toISOString().slice(0, 10),
  logistics_company: '', tracking_no: '', freight_amount: 0,
  warehouse_id: '', notes: ''
})

const itemsTotal = computed(() => orderItems.value.reduce((s, i) => s + (i.line_total || 0), 0))

const statusMap: Record<string, string> = {
  draft: '草稿', confirmed: '已确认', in_production: '生产中', partially_delivered: '部分发货',
  completed: '已完成', cancelled: '已取消'
}
const statusTagType: Record<string, string> = {
  draft: 'info', confirmed: '', in_production: 'warning', partially_delivered: 'warning',
  completed: 'success', cancelled: 'danger'
}
const payMap: Record<string, string> = { pending: '待收款', partial: '部分收款', paid: '已收款' }
const payTagType: Record<string, string> = { pending: 'danger', partial: 'warning', paid: 'success' }

function statusLabel(s: string) { return statusMap[s] || s }
function statusTag(s: string) { return statusTagType[s] || 'info' as const }
function payLabel(s: string) { return payMap[s] || s }
function payTag(s: string) { return payTagType[s] || 'info' as const }
function getCustomerName(id: string) {
  const c = customers.value.find(c => c.id === id)
  return c ? `${c.customer_name}` : ''
}
function getProductName(id: string) {
  const p = products.value.find(p => p.id === id)
  return p ? `${p.product_code} ${p.product_name}` : ''
}

const statusFlow: string[] = ['draft', 'confirmed', 'in_production', 'partially_delivered', 'completed']

async function advanceStatus(order: SalesOrder) {
  const idx = statusFlow.indexOf(order.order_status)
  if (idx >= 0 && idx < statusFlow.length - 1) {
    try {
      await orderStore.updateStatus(order.id, statusFlow[idx + 1])
      ElMessage.success(`状态已更新为「${statusLabel(statusFlow[idx + 1])}」`)
    } catch (e) { ElMessage.error((e as Error).message || '更新失败') }
  }
}

function showCreateDialog() {
  dialogForm.customer_id = ''
  dialogForm.order_date = new Date().toISOString().slice(0, 10)
  dialogForm.delivery_date = ''
  dialogForm.notes = ''
  dialogVisible.value = true
}

async function handleCreate() {
  if (!dialogFormRef.value) return
  await dialogFormRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      await orderStore.createOrder({ ...dialogForm })
      ElMessage.success('订单创建成功')
      dialogVisible.value = false
    } catch (e) { ElMessage.error((e as Error).message || '创建失败') }
    finally { saving.value = false }
  })
}

async function handleDelete(id: string) {
  try { await orderStore.deleteOrder(id); ElMessage.success('订单已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

async function showItemsDialog(order: SalesOrder) {
  currentOrder.value = order
  orderItems.value = await orderStore.getItems(order.id)
  addingItem.value = false
  itemsVisible.value = true
}

function showAddItem() {
  newItem.product_id = ''; newItem.quantity = 1; newItem.unit_price = 0; newItem.discount = 1
  addingItem.value = true
}

async function confirmAddItem() {
  if (!newItem.product_id || !currentOrder.value) return
  addingItemSaving.value = true
  try {
    await orderStore.addItem({
      order_id: currentOrder.value.id,
      product_id: newItem.product_id,
      quantity: newItem.quantity,
      unit_price: newItem.unit_price,
      discount: newItem.discount
    })
    orderItems.value = await orderStore.getItems(currentOrder.value.id)
    addingItem.value = false
  } catch (e) { ElMessage.error((e as Error).message || '添加失败') }
  finally { addingItemSaving.value = false }
}

async function handleRemoveItem(id: string) {
  try {
    await orderStore.removeItem(id)
    if (currentOrder.value) orderItems.value = await orderStore.getItems(currentOrder.value.id)
  } catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

function showDeliveryDialog(order: SalesOrder) {
  currentOrder.value = order
  deliveryForm.delivery_date = new Date().toISOString().slice(0, 10)
  deliveryForm.logistics_company = ''; deliveryForm.tracking_no = ''
  deliveryForm.freight_amount = 0; deliveryForm.warehouse_id = ''; deliveryForm.notes = ''
  deliveryVisible.value = true
}

async function handleCreateDelivery() {
  if (!currentOrder.value) return
  deliverySaving.value = true
  try {
    await deliveryStore.createDelivery({
      sales_order_id: currentOrder.value.id,
      delivery_date: deliveryForm.delivery_date,
      logistics_company: deliveryForm.logistics_company || undefined,
      tracking_no: deliveryForm.tracking_no || undefined,
      freight_amount: deliveryForm.freight_amount,
      notes: deliveryForm.notes || undefined
    })
    ElMessage.success('发货单创建成功')
    deliveryVisible.value = false
  } catch (e) { ElMessage.error((e as Error).message || '创建失败') }
  finally { deliverySaving.value = false }
}

onMounted(async () => {
  await Promise.all([
    orderStore.fetchOrders(),
    customerStore.fetchCustomers(),
    productStore.fetchProducts(),
    inventoryStore.fetchWarehouses('finished')
  ])
})
</script>

<style lang="scss" scoped>
.page-header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: var(--space-md); }
.items-header { display: flex; justify-content: space-between; align-items: center; }
.items-total { font-size: var(--font-size-h2); font-weight: var(--font-weight-semibold); color: var(--color-primary); }
.add-item-form { display: flex; gap: var(--space-sm); align-items: center; margin-top: var(--space-md); padding-top: var(--space-md); border-top: 1px solid var(--color-border-default); }
</style>
