<template>
  <div class="inventory-view">
    <div class="page-header">
      <el-button type="primary" @click="showStockInDialog">
        <el-icon><Plus /></el-icon>
        入库
      </el-button>
    </div>

    <!-- Alerts -->
    <el-alert v-if="hasAlerts" :title="`${alertCount} 项库存预警`" type="warning" show-icon closable class="mb-16" />

    <el-tabs v-model="activeTab" @tab-change="loadTabData">
      <el-tab-pane label="成品库存" name="finished">
        <el-table :data="inventoryStore.finishedGoods" v-loading="inventoryStore.loading" stripe
          empty-text="暂无库存记录，请先入库">
          <el-table-column label="产品编码" width="150">
            <template #default="{ row }">{{ getProductCode(row.product_id) }}</template>
          </el-table-column>
          <el-table-column label="产品名称" min-width="180">
            <template #default="{ row }">{{ getProductName(row.product_id) }}</template>
          </el-table-column>
          <el-table-column label="仓库" width="100">
            <template #default="{ row }">{{ getWarehouseName(row.warehouse_id) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="库存数量" width="100" sortable />
          <el-table-column prop="locked_quantity" label="锁定数量" width="100" />
          <el-table-column label="可用" width="80">
            <template #default="{ row }">
              <el-tag :type="(row.quantity - row.locked_quantity) <= row.safety_stock ? 'warning' : 'success'" size="small">
                {{ row.quantity - row.locked_quantity }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="safety_stock" label="安全库存" width="90" />
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="板件库存" name="panel">
        <el-table :data="inventoryStore.panels" v-loading="inventoryStore.loading" stripe
          empty-text="暂无板件库存">
          <el-table-column prop="panel_code" label="板件编码" width="140" />
          <el-table-column prop="material_type" label="基材" width="100" />
          <el-table-column label="尺寸(mm)" width="140">
            <template #default="{ row }">{{ row.length_mm }}×{{ row.width_mm }}×{{ row.thickness_mm }}</template>
          </el-table-column>
          <el-table-column label="仓库" width="100">
            <template #default="{ row }">{{ getWarehouseName(row.warehouse_id) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="库存数量" width="100" sortable />
          <el-table-column prop="safety_stock" label="安全库存" width="90" />
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="五金库存" name="hardware">
        <el-table :data="inventoryStore.hardware" v-loading="inventoryStore.loading" stripe
          empty-text="暂无五金库存">
          <el-table-column prop="hardware_name" label="五金名称" min-width="150" />
          <el-table-column prop="hardware_code" label="五金编码" width="140" />
          <el-table-column prop="specification" label="规格" width="120" />
          <el-table-column label="仓库" width="100">
            <template #default="{ row }">{{ getWarehouseName(row.warehouse_id) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="库存数量" width="100" sortable />
          <el-table-column prop="safety_stock" label="安全库存" width="90" />
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- Stock In Dialog -->
    <el-dialog v-model="stockInVisible" title="入库" width="500px">
      <el-form ref="stockInFormRef" :model="stockInForm" label-width="80px">
        <el-form-item label="库存类型" prop="inventoryType">
          <el-select v-model="stockInForm.inventoryType" @change="onStockTypeChange">
            <el-option label="成品" value="finished" />
            <el-option label="板件" value="panel" />
            <el-option label="五金" value="hardware" />
          </el-select>
        </el-form-item>
        <el-form-item label="仓库" prop="warehouseId">
          <el-select v-model="stockInForm.warehouseId">
            <el-option v-for="w in filteredWarehouses" :key="w.id" :label="w.name" :value="w.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="stockInForm.inventoryType === 'finished'" label="产品">
          <el-select v-model="stockInForm.itemId" filterable placeholder="选择产品">
            <el-option v-for="p in productStore.products" :key="p.id" :label="`${p.product_code} ${p.product_name}`" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-else label="物料编码">
          <el-input v-model="stockInForm.itemId" :placeholder="stockInForm.inventoryType === 'panel' ? '板件编码' : '五金编码'" />
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="stockInForm.quantity" :min="1" :max="99999" />
        </el-form-item>
        <el-form-item label="单价">
          <el-input-number v-model="stockInForm.unitCost" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="stockInForm.notes" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="stockInVisible = false">取消</el-button>
        <el-button type="primary" @click="handleStockIn" :loading="stockSaving">确认入库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useInventoryStore } from '../stores/inventory.store'
import { useProductStore } from '../stores/product.store'
import type { FormInstance } from 'element-plus'
import { ElMessage } from 'element-plus'

const inventoryStore = useInventoryStore()
const productStore = useProductStore()

const activeTab = ref('finished')
const stockInVisible = ref(false)
const stockInFormRef = ref<FormInstance>()
const stockSaving = ref(false)

const stockInForm = reactive({
  inventoryType: 'finished' as 'finished' | 'panel' | 'hardware',
  warehouseId: '',
  itemId: '',
  quantity: 1,
  unitCost: 0,
  notes: ''
})

const filteredWarehouses = computed(() => {
  return inventoryStore.warehouses.filter(w => w.warehouse_type === stockInForm.inventoryType)
})

const hasAlerts = computed(() => {
  const a = inventoryStore.alerts
  if (!a) return false
  return a.finished.length + a.panels.length + a.hardware.length > 0
})

const alertCount = computed(() => {
  const a = inventoryStore.alerts
  if (!a) return 0
  return a.finished.length + a.panels.length + a.hardware.length
})

function getWarehouseName(id: string): string {
  return inventoryStore.warehouses.find(w => w.id === id)?.name || ''
}
function getProductCode(id: string): string {
  return productStore.products.find(p => p.id === id)?.product_code || ''
}
function getProductName(id: string): string {
  return productStore.products.find(p => p.id === id)?.product_name || ''
}

function onStockTypeChange() {
  stockInForm.warehouseId = ''
  stockInForm.itemId = ''
}

function showStockInDialog() {
  stockInForm.inventoryType = 'finished'
  stockInForm.warehouseId = ''
  stockInForm.itemId = ''
  stockInForm.quantity = 1
  stockInForm.unitCost = 0
  stockInForm.notes = ''
  stockInVisible.value = true
}

async function handleStockIn() {
  stockSaving.value = true
  try {
    await inventoryStore.stockIn({
      inventoryType: stockInForm.inventoryType,
      warehouseId: stockInForm.warehouseId,
      items: [{ itemId: stockInForm.itemId, quantity: stockInForm.quantity, unitCost: stockInForm.unitCost || undefined }],
      notes: stockInForm.notes
    })
    ElMessage.success('入库成功')
    stockInVisible.value = false
    loadTabData()
  } catch (error) {
    ElMessage.error((error as Error).message || '入库失败')
  } finally { stockSaving.value = false }
}

function loadTabData() {
  if (activeTab.value === 'finished') inventoryStore.fetchFinished()
  else if (activeTab.value === 'panel') inventoryStore.fetchPanels()
  else inventoryStore.fetchHardware()
}

onMounted(async () => {
  await Promise.all([
    inventoryStore.fetchWarehouses(),
    productStore.fetchProducts(),
    inventoryStore.fetchFinished(),
    inventoryStore.fetchAlerts()
  ])
})
</script>

<style lang="scss" scoped>
.page-header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: var(--space-md); }
</style>
