<template>
  <div class="mrp-view">
    <div class="page-header">
      <h2>MRP 物料需求运算</h2>
    </div>

    <el-card shadow="never" class="mrp-input">
      <el-form :inline="true" :model="mrpForm" label-width="80px">
        <el-form-item label="成品仓库">
          <el-select v-model="mrpForm.panelWhId" clearable filterable placeholder="选择板件仓库">
            <el-option v-for="w in panelWhs" :key="w.id" :label="w.name" :value="w.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="五金仓库">
          <el-select v-model="mrpForm.hwWhId" clearable filterable placeholder="选择五金仓库">
            <el-option v-for="w in hwWhs" :key="w.id" :label="w.name" :value="w.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="runFullMrp" :loading="running">
            <el-icon><DataAnalysis /></el-icon> 全局MRP运算
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Single Product MRP -->
    <el-card shadow="never" class="mrp-single">
      <template #header>单产品MRP运算</template>
      <el-form :inline="true" :model="singleForm">
        <el-form-item label="产品">
          <el-select v-model="singleForm.productId" filterable placeholder="选择产品" style="width: 240px">
            <el-option v-for="p in products" :key="p.id" :label="`${p.product_code} ${p.product_name}`" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标数量">
          <el-input-number v-model="singleForm.targetQty" :min="1" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="runSingleMrp" :loading="singleRunning">开始运算</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- MRP Results -->
    <div v-if="results.length > 0" class="mrp-results">
      <template v-for="(result, idx) in results" :key="idx">
        <el-card shadow="never" class="mrp-card">
          <template #header>
            <div class="result-header">
              <span>{{ result.productCode }} {{ result.productName }}</span>
              <el-tag v-if="result.shortfall > 0" type="danger">缺口 {{ result.shortfall }}</el-tag>
              <el-tag v-else type="success">库存充足</el-tag>
            </div>
          </template>

          <!-- Panels -->
          <h4 v-if="result.panels?.length">板件需求</h4>
          <el-table v-if="result.panels?.length" :data="result.panels" stripe size="small">
            <el-table-column prop="panelCode" label="板件编码" width="130" />
            <el-table-column prop="panelName" label="板件名称" min-width="140" />
            <el-table-column prop="requiredQty" label="需求量" width="80" />
            <el-table-column prop="inStock" label="库存" width="80" />
            <el-table-column label="需采购" width="80">
              <template #default="{ row }">
                <el-tag :type="row.toOrder > 0 ? 'danger' : 'success'" size="small">{{ row.toOrder }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <!-- Hardware -->
          <h4 v-if="result.hardware?.length" style="margin-top: 16px">五金需求</h4>
          <el-table v-if="result.hardware?.length" :data="result.hardware" stripe size="small">
            <el-table-column prop="hardwareCode" label="五金编码" width="130" />
            <el-table-column prop="hardwareName" label="五金名称" min-width="140" />
            <el-table-column prop="requiredQty" label="需求量" width="80" />
            <el-table-column prop="inStock" label="库存" width="80" />
            <el-table-column label="需采购" width="80">
              <template #default="{ row }">
                <el-tag :type="row.toOrder > 0 ? 'danger' : 'success'" size="small">{{ row.toOrder }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <el-empty v-if="!result.panels?.length && !result.hardware?.length" description="该产品无BOM数据" />
        </el-card>
      </template>
    </div>

    <el-empty v-if="!running && results.length === 0 && !singleRunning" description="选择产品并输入目标数量，或点击全局MRP运算" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useProductStore } from '../stores/product.store'
import { useInventoryStore } from '../stores/inventory.store'
import { ElMessage } from 'element-plus'

const productStore = useProductStore()
const inventoryStore = useInventoryStore()

const running = ref(false)
const singleRunning = ref(false)
const results = ref<MrpResult[]>([])

interface MrpResult {
  productId: string; productCode: string; productName: string; shortfall: number
  panels: { panelName: string; panelCode: string; requiredQty: number; inStock: number; toOrder: number }[]
  hardware: { hardwareName: string; hardwareCode: string; requiredQty: number; inStock: number; toOrder: number }[]
}

const products = computed(() => productStore.products)
const panelWhs = computed(() => inventoryStore.warehouses.filter(w => w.warehouse_type === 'panel'))
const hwWhs = computed(() => inventoryStore.warehouses.filter(w => w.warehouse_type === 'hardware'))

const mrpForm = reactive({ panelWhId: '', hwWhId: '' })
const singleForm = reactive({ productId: '', targetQty: 100 })

async function runFullMrp() {
  running.value = true
  results.value = []
  try {
    const data = await window.api.mrpRunFull(
      mrpForm.panelWhId || undefined,
      mrpForm.hwWhId || undefined
    )
    results.value = data.map(r => ({
      productId: r.productId,
      productCode: r.productCode,
      productName: r.productName,
      shortfall: r.shortfall,
      panels: r.panels || [],
      hardware: r.hardware || []
    }))
    ElMessage.success(`MRP运算完成，共分析 ${data.length} 个产品`)
  } catch (e) { ElMessage.error((e as Error).message || 'MRP运算失败') }
  finally { running.value = false }
}

async function runSingleMrp() {
  if (!singleForm.productId) return
  singleRunning.value = true
  try {
    const r = await window.api.mrpCalculate(
      singleForm.productId, singleForm.targetQty,
      mrpForm.panelWhId || undefined,
      mrpForm.hwWhId || undefined
    )
    if (r) {
      results.value = [{
        productId: r.productId,
        productCode: r.productCode,
        productName: r.productName,
        shortfall: r.shortfall,
        panels: r.panels || [],
        hardware: r.hardware || []
      }]
    } else {
      results.value = []
      ElMessage.warning('该产品未配置BOM数据')
    }
  } catch (e) { ElMessage.error((e as Error).message || '运算失败') }
  finally { singleRunning.value = false }
}

onMounted(async () => {
  await Promise.all([productStore.fetchProducts(), inventoryStore.fetchWarehouses()])
})
</script>

<style lang="scss" scoped>
.page-header { margin-bottom: var(--space-md); }
.page-header h2 { font-size: var(--font-size-h1); font-weight: var(--font-weight-semibold); margin: 0; }
.mrp-input { margin-bottom: var(--space-md); }
.mrp-single { margin-bottom: var(--space-lg); }
.mrp-results { display: flex; flex-direction: column; gap: var(--space-md); }
.mrp-card h4 { font-size: var(--font-size-body); font-weight: var(--font-weight-medium); margin: 0 0 var(--space-sm); color: var(--color-text-secondary); }
.result-header { display: flex; align-items: center; gap: var(--space-md); font-weight: var(--font-weight-semibold); }
</style>
