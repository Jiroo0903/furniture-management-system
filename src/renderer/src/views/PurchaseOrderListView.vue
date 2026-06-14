<template>
  <div class="purchase-view">
    <div class="page-header">
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        新增采购单
      </el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="orderStore.orders" v-loading="orderStore.loading" stripe
        empty-text="暂无采购订单">
        <el-table-column prop="order_no" label="采购单号" width="160" />
        <el-table-column label="供应商" min-width="150">
          <template #default="{ row }">{{ getSupplierName(row.supplier_id) }}</template>
        </el-table-column>
        <el-table-column prop="order_date" label="下单日期" width="110" />
        <el-table-column prop="expected_date" label="预计到货" width="110" />
        <el-table-column prop="total_amount" label="采购金额" width="120" sortable>
          <template #default="{ row }">¥{{ (row.total_amount || 0).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="订单状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.order_status)" size="small">{{ statusLabel(row.order_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="付款状态" width="100">
          <template #default="{ row }">
            <el-tag :type="payTag(row.payment_status)" size="small">{{ payLabel(row.payment_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button text size="small" @click="showItemsDialog(row)">明细</el-button>
            <el-button v-if="row.order_status !== 'completed' && row.order_status !== 'cancelled'" text size="small" @click="advanceStatus(row)">推进</el-button>
            <el-popconfirm title="确定删除该采购单？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Create Dialog -->
    <el-dialog v-model="dialogVisible" title="新增采购订单" width="550px">
      <el-form ref="dialogFormRef" :model="dialogForm" :rules="dialogRules" label-width="80px">
        <el-form-item label="供应商" prop="supplier_id">
          <el-select v-model="dialogForm.supplier_id" filterable placeholder="选择供应商">
            <el-option v-for="s in suppliers" :key="s.id" :label="`${s.supplier_code} ${s.supplier_name}`" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="下单日期" prop="order_date">
          <el-date-picker v-model="dialogForm.order_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="预计到货">
          <el-date-picker v-model="dialogForm.expected_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="来源类型">
          <el-select v-model="dialogForm.source_type" clearable>
            <el-option label="MRP建议" value="mrp" />
            <el-option label="手动下单" value="manual" />
            <el-option label="安全库存" value="safety_stock" />
          </el-select>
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

    <!-- Items Dialog -->
    <el-dialog v-model="itemsVisible" :title="`采购明细 - ${currentOrder?.order_no}`" width="800px">
      <div class="items-header">
        <el-button type="primary" size="small" @click="showAddItem">
          <el-icon><Plus /></el-icon>添加物料
        </el-button>
        <span class="items-total">合计：¥{{ itemsTotal.toLocaleString() }}</span>
      </div>
      <el-table :data="orderItems" stripe size="small" style="margin-top: 12px">
        <el-table-column label="物料类型" width="90">
          <template #default="{ row }">{{ matTypeLabel(row.material_type) }}</template>
        </el-table-column>
        <el-table-column prop="material_code" label="物料编码" width="130" />
        <el-table-column prop="material_name" label="名称" min-width="140" />
        <el-table-column prop="specification" label="规格" width="100" />
        <el-table-column prop="unit" label="单位" width="60" />
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column label="单价" width="100">
          <template #default="{ row }">¥{{ row.unit_price.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="小计" width="110">
          <template #default="{ row }">¥{{ row.line_total.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="已收" width="70">
          <template #default="{ row }">
            <span :class="{ 'received-full': row.received_quantity >= row.quantity }">
              {{ row.received_quantity }}/{{ row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-button v-if="row.received_quantity < row.quantity" text size="small" @click="showReceive(row)">收货</el-button>
            <el-button text type="danger" size="small" @click="handleRemoveItem(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Add Item Form -->
      <div v-if="addingItem" class="add-item-form">
        <el-select v-model="newItem.material_type" placeholder="物料类型" style="width: 100px">
          <el-option label="板材" value="panel" />
          <el-option label="五金" value="hardware" />
          <el-option label="包装" value="packaging" />
          <el-option label="其他" value="other" />
        </el-select>
        <el-input v-model="newItem.material_code" placeholder="物料编码" style="width: 120px" />
        <el-input v-model="newItem.material_name" placeholder="名称" style="width: 130px" />
        <el-input v-model="newItem.specification" placeholder="规格" style="width: 100px" />
        <el-input v-model="newItem.unit" placeholder="单位" style="width: 60px" />
        <el-input-number v-model="newItem.quantity" :min="1" placeholder="数量" style="width: 90px" />
        <el-input-number v-model="newItem.unit_price" :min="0" :precision="2" placeholder="单价" style="width: 110px" />
        <el-button type="primary" size="small" @click="confirmAddItem" :loading="addingItemSaving">确认</el-button>
        <el-button size="small" @click="addingItem = false">取消</el-button>
      </div>
    </el-dialog>

    <!-- Receive Dialog -->
    <el-dialog v-model="receiveVisible" title="收货" width="350px">
      <div style="margin-bottom: 12px">
        <strong>{{ receiveTarget?.material_code }}</strong> - {{ receiveTarget?.material_name }}
      </div>
      <div style="margin-bottom: 12px">
        已收 {{ receiveTarget?.received_quantity ?? 0 }} / {{ receiveTarget?.quantity ?? 0 }}，
        本次收货数量：
      </div>
      <el-input-number v-model="receiveQty" :min="1" :max="(receiveTarget?.quantity ?? 1) - (receiveTarget?.received_quantity ?? 0)" />
      <template #footer>
        <el-button @click="receiveVisible = false">取消</el-button>
        <el-button type="primary" @click="handleReceive" :loading="receiveSaving">确认收货</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { usePurchaseOrderStore } from '../stores/order.store'
import { useSupplierStore } from '../stores/partner.store'
import type { PurchaseOrder, PurchaseOrderItem } from '../../preload/index.d'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const orderStore = usePurchaseOrderStore()
const supplierStore = useSupplierStore()

const dialogVisible = ref(false)
const dialogFormRef = ref<FormInstance>()
const saving = ref(false)
const itemsVisible = ref(false)
const currentOrder = ref<PurchaseOrder | null>(null)
const orderItems = ref<PurchaseOrderItem[]>([])
const addingItem = ref(false)
const addingItemSaving = ref(false)
const receiveVisible = ref(false)
const receiveTarget = ref<PurchaseOrderItem | null>(null)
const receiveQty = ref(1)
const receiveSaving = ref(false)

const suppliers = computed(() => supplierStore.suppliers)

const dialogForm = reactive({
  supplier_id: '', order_date: new Date().toISOString().slice(0, 10),
  expected_date: '', source_type: '', notes: ''
})

const dialogRules: FormRules = {
  supplier_id: [{ required: true, message: '请选择供应商', trigger: 'change' }],
  order_date: [{ required: true, message: '请选择日期', trigger: 'change' }]
}

const newItem = reactive({
  material_type: 'panel', material_code: '', material_name: '',
  specification: '', unit: '', quantity: 1, unit_price: 0
})

const statusMap: Record<string, string> = {
  draft: '草稿', ordered: '已下单', partially_received: '部分收货',
  received: '已收货', completed: '已完成', cancelled: '已取消'
}
const statusTagType: Record<string, string> = {
  draft: 'info', ordered: '', partially_received: 'warning',
  received: 'success', completed: 'success', cancelled: 'danger'
}
const payMap: Record<string, string> = { pending: '待付款', partial: '部分付款', paid: '已付款' }
const payTagType: Record<string, string> = { pending: 'danger', partial: 'warning', paid: 'success' }
const matTypeMap: Record<string, string> = { panel: '板材', hardware: '五金', packaging: '包装', other: '其他' }

function statusLabel(s: string) { return statusMap[s] || s }
function statusTag(s: string) { return statusTagType[s] || 'info' as const }
function payLabel(s: string) { return payMap[s] || s }
function payTag(s: string) { return payTagType[s] || 'info' as const }
function matTypeLabel(t: string) { return matTypeMap[t] || t }
function getSupplierName(id: string) {
  const s = suppliers.value.find(s => s.id === id)
  return s?.supplier_name || ''
}

const itemsTotal = computed(() => orderItems.value.reduce((s, i) => s + (i.line_total || 0), 0))

const statusFlow: string[] = ['draft', 'ordered', 'partially_received', 'received', 'completed']

async function advanceStatus(order: PurchaseOrder) {
  const idx = statusFlow.indexOf(order.order_status)
  if (idx >= 0 && idx < statusFlow.length - 1) {
    try {
      await orderStore.updateStatus(order.id, statusFlow[idx + 1])
      ElMessage.success(`状态已更新为「${statusLabel(statusFlow[idx + 1])}」`)
    } catch (e) { ElMessage.error((e as Error).message || '更新失败') }
  }
}

function showCreateDialog() {
  dialogForm.supplier_id = ''
  dialogForm.order_date = new Date().toISOString().slice(0, 10)
  dialogForm.expected_date = ''; dialogForm.source_type = ''; dialogForm.notes = ''
  dialogVisible.value = true
}

async function handleCreate() {
  if (!dialogFormRef.value) return
  await dialogFormRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      await orderStore.createOrder({ ...dialogForm })
      ElMessage.success('采购单创建成功')
      dialogVisible.value = false
    } catch (e) { ElMessage.error((e as Error).message || '创建失败') }
    finally { saving.value = false }
  })
}

async function handleDelete(id: string) {
  try { await orderStore.deleteOrder(id); ElMessage.success('采购单已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

async function showItemsDialog(order: PurchaseOrder) {
  currentOrder.value = order
  orderItems.value = await orderStore.getItems(order.id)
  addingItem.value = false
  itemsVisible.value = true
}

function showAddItem() {
  newItem.material_type = 'panel'; newItem.material_code = ''; newItem.material_name = ''
  newItem.specification = ''; newItem.unit = ''; newItem.quantity = 1; newItem.unit_price = 0
  addingItem.value = true
}

async function confirmAddItem() {
  if (!newItem.material_code || !newItem.material_name || !currentOrder.value) return
  addingItemSaving.value = true
  try {
    await orderStore.addItem({
      order_id: currentOrder.value.id,
      material_type: newItem.material_type,
      material_code: newItem.material_code,
      material_name: newItem.material_name,
      specification: newItem.specification || undefined,
      unit: newItem.unit || undefined,
      quantity: newItem.quantity,
      unit_price: newItem.unit_price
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

function showReceive(item: PurchaseOrderItem) {
  receiveTarget.value = item
  receiveQty.value = (item.quantity || 0) - (item.received_quantity || 0)
  receiveVisible.value = true
}

async function handleReceive() {
  if (!receiveTarget.value) return
  receiveSaving.value = true
  try {
    await orderStore.receiveItem(receiveTarget.value.id, receiveQty.value)
    if (currentOrder.value) orderItems.value = await orderStore.getItems(currentOrder.value.id)
    ElMessage.success('收货成功')
    receiveVisible.value = false
  } catch (e) { ElMessage.error((e as Error).message || '收货失败') }
  finally { receiveSaving.value = false }
}

onMounted(async () => {
  await Promise.all([orderStore.fetchOrders(), supplierStore.fetchSuppliers()])
})
</script>

<style lang="scss" scoped>
.page-header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: var(--space-md); }
.items-header { display: flex; justify-content: space-between; align-items: center; }
.items-total { font-size: var(--font-size-h2); font-weight: var(--font-weight-semibold); color: var(--color-primary); }
.add-item-form { display: flex; gap: var(--space-sm); align-items: center; margin-top: var(--space-md); padding-top: var(--space-md); border-top: 1px solid var(--color-border-default); flex-wrap: wrap; }
.received-full { color: var(--color-success); font-weight: var(--font-weight-semibold); }
</style>
