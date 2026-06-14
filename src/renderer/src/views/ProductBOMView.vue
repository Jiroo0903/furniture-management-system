<template>
  <div class="bom-view" v-loading="bomStore.loading">
    <div class="page-header">
      <el-button @click="router.back()">
        <el-icon><ArrowLeft /></el-icon> 返回产品详情
      </el-button>
      <span class="page-title">{{ product?.product_name }} - BOM与物料管理</span>
    </div>

    <el-tabs v-model="activeTab">
      <!-- Tab 1: Panel BOM -->
      <el-tab-pane label="板件BOM" name="panels">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showPanelDialog(null)">
            <el-icon><Plus /></el-icon> 添加板件
          </el-button>
          <span class="tab-summary">{{ bomStore.panels.length }} 种板件，共 {{ panelTotalQty }} 块</span>
        </div>
        <el-table :data="bomStore.panels" stripe size="small" empty-text="暂无板件BOM">
          <el-table-column prop="panel_code" label="板件编码" width="120" />
          <el-table-column prop="panel_name" label="板件名称" min-width="140" />
          <el-table-column prop="material_type" label="基材" width="90" />
          <el-table-column label="尺寸(mm)" width="150">
            <template #default="{ row }">{{ row.length_mm }} × {{ row.width_mm }} × {{ row.thickness_mm }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="60" />
          <el-table-column prop="edge_banding" label="封边" width="100" />
          <el-table-column prop="grain_direction" label="纹理方向" width="90" />
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button text size="small" @click="showPanelDialog(row)">编辑</el-button>
              <el-popconfirm title="确定删除？" @confirm="handleDeletePanel(row.id)">
                <template #reference>
                  <el-button text type="danger" size="small">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Tab 2: Hardware BOM -->
      <el-tab-pane label="五金BOM" name="hardware">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showHwDialog(null)">
            <el-icon><Plus /></el-icon> 添加五金
          </el-button>
          <span class="tab-summary">{{ bomStore.hardware.length }} 种五金</span>
        </div>
        <el-table :data="bomStore.hardware" stripe size="small" empty-text="暂无五金BOM">
          <el-table-column prop="hardware_code" label="五金编码" width="120" />
          <el-table-column prop="hardware_name" label="五金名称" min-width="140" />
          <el-table-column prop="specification" label="规格" width="120" />
          <el-table-column prop="unit" label="单位" width="60" />
          <el-table-column prop="quantity_per_set" label="每套用量" width="90" />
          <el-table-column label="成本单价" width="100">
            <template #default="{ row }">¥{{ (row.unit_cost || 0).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button text size="small" @click="showHwDialog(row)">编辑</el-button>
              <el-popconfirm title="确定删除？" @confirm="handleDeleteHw(row.id)">
                <template #reference>
                  <el-button text type="danger" size="small">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Tab 3: Colors -->
      <el-tab-pane label="配色管理" name="colors">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showColorDialog(null)">
            <el-icon><Plus /></el-icon> 添加配色
          </el-button>
        </div>
        <el-table :data="bomStore.colors" stripe size="small" empty-text="暂未配置配色">
          <el-table-column prop="color_code" label="色号" width="120" />
          <el-table-column prop="color_name" label="颜色名称" min-width="150" />
          <el-table-column label="默认" width="70">
            <template #default="{ row }">
              <el-tag v-if="row.is_default" type="success" size="small">默认</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button text size="small" @click="showColorDialog(row)">编辑</el-button>
              <el-popconfirm title="确定删除？" @confirm="handleDeleteColor(row.id)">
                <template #reference>
                  <el-button text type="danger" size="small">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Tab 4: Packaging -->
      <el-tab-pane label="包装方案" name="packaging">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showPackagingDialog(null)">
            <el-icon><Plus /></el-icon> 新建方案
          </el-button>
        </div>
        <el-collapse v-if="bomStore.packagingPlans.length" v-model="expandedPlans">
          <el-collapse-item v-for="plan in bomStore.packagingPlans" :key="plan.id" :name="plan.id">
            <template #title>
              <div class="plan-title">
                <span>{{ plan.plan_name }}</span>
                <el-tag v-if="plan.is_default" type="success" size="small">默认</el-tag>
                <span class="plan-meta">{{ plan.packages_per_set }}件/套
                  <template v-if="plan.total_volume_cbm"> | {{ plan.total_volume_cbm }}m³</template>
                  <template v-if="plan.total_weight_kg"> | {{ plan.total_weight_kg }}kg</template>
                </span>
              </div>
            </template>
            <div class="plan-actions">
              <el-button size="small" @click="addDetail(plan.id)">添加包裹</el-button>
              <el-button size="small" @click="showPackagingDialog(plan)">编辑方案</el-button>
              <el-popconfirm title="确定删除该方案？" @confirm="handleDeletePlan(plan.id)">
                <template #reference>
                  <el-button size="small" type="danger">删除</el-button>
                </template>
              </el-popconfirm>
            </div>
            <el-table :data="bomStore.packagingDetails[plan.id] || []" stripe size="small" style="margin-top: 8px">
              <el-table-column prop="package_no" label="包裹号" width="80" />
              <el-table-column prop="package_type" label="类型" width="100" />
              <el-table-column prop="dimensions" label="尺寸" width="140" />
              <el-table-column prop="weight_kg" label="重量(kg)" width="100" />
              <el-table-column prop="contents" label="内容物" min-width="150" />
              <el-table-column label="操作" width="100">
                <template #default="{ row }">
                  <el-button text type="danger" size="small" @click="handleDeleteDetail(row.id, plan.id)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-collapse-item>
        </el-collapse>
        <el-empty v-else description="暂无包装方案" />
      </el-tab-pane>
    </el-tabs>

    <!-- Panel Dialog -->
    <el-dialog v-model="panelVisible" :title="editPanel ? '编辑板件' : '添加板件'" width="520px">
      <el-form ref="panelFormRef" :model="panelForm" label-width="80px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="板件编码"><el-input v-model="panelForm.panel_code" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="板件名称"><el-input v-model="panelForm.panel_name" /></el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="基材">
          <el-select v-model="panelForm.material_type">
            <el-option label="实木颗粒板" value="实木颗粒板" />
            <el-option label="多层实木板" value="多层实木板" />
            <el-option label="密度板" value="密度板" />
            <el-option label="生态板" value="生态板" />
            <el-option label="橡胶木" value="橡胶木" />
            <el-option label="白蜡木" value="白蜡木" />
            <el-option label="榉木" value="榉木" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="长(mm)"><el-input-number v-model="panelForm.length_mm" :min="1" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="宽(mm)"><el-input-number v-model="panelForm.width_mm" :min="1" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="厚(mm)"><el-input-number v-model="panelForm.thickness_mm" :min="1" /></el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="数量"><el-input-number v-model="panelForm.quantity" :min="1" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="封边"><el-input v-model="panelForm.edge_banding" placeholder="四边封/无" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="纹理方向">
              <el-select v-model="panelForm.grain_direction" clearable>
                <el-option label="竖纹" value="竖纹" />
                <el-option label="横纹" value="横纹" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="钻孔备注"><el-input v-model="panelForm.drilling_notes" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="panelVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePanel" :loading="saving">{{ editPanel ? '保存' : '添加' }}</el-button>
      </template>
    </el-dialog>

    <!-- Hardware Dialog -->
    <el-dialog v-model="hwVisible" :title="editHw ? '编辑五金' : '添加五金'" width="500px">
      <el-form ref="hwFormRef" :model="hwForm" label-width="80px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="五金编码"><el-input v-model="hwForm.hardware_code" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="五金名称"><el-input v-model="hwForm.hardware_name" /></el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="规格"><el-input v-model="hwForm.specification" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位"><el-input v-model="hwForm.unit" placeholder="个/套/包" /></el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="每套用量"><el-input-number v-model="hwForm.quantity_per_set" :min="1" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="成本单价"><el-input-number v-model="hwForm.unit_cost" :min="0" :precision="2" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="hwVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveHw" :loading="saving">{{ editHw ? '保存' : '添加' }}</el-button>
      </template>
    </el-dialog>

    <!-- Color Dialog -->
    <el-dialog v-model="colorVisible" :title="editColor ? '编辑配色' : '添加配色'" width="400px">
      <el-form ref="colorFormRef" :model="colorForm" label-width="80px">
        <el-form-item label="色号"><el-input v-model="colorForm.color_code" /></el-form-item>
        <el-form-item label="颜色名称"><el-input v-model="colorForm.color_name" /></el-form-item>
        <el-form-item label="设为默认">
          <el-switch v-model="colorForm.is_default" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="colorVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveColor" :loading="saving">{{ editColor ? '保存' : '添加' }}</el-button>
      </template>
    </el-dialog>

    <!-- Packaging Plan Dialog -->
    <el-dialog v-model="packagingVisible" :title="editPackaging ? '编辑方案' : '新建包装方案'" width="480px">
      <el-form ref="packagingFormRef" :model="packagingForm" label-width="90px">
        <el-form-item label="方案名称"><el-input v-model="packagingForm.plan_name" /></el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="件数/套"><el-input-number v-model="packagingForm.packages_per_set" :min="1" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设为默认">
              <el-switch v-model="packagingForm.is_default" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="总体积(m³)"><el-input-number v-model="packagingForm.total_volume_cbm" :min="0" :precision="3" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="总重量(kg)"><el-input-number v-model="packagingForm.total_weight_kg" :min="0" :precision="2" /></el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="包装材料"><el-input v-model="packagingForm.packaging_materials" /></el-form-item>
        <el-form-item label="堆垛说明"><el-input v-model="packagingForm.stacking_notes" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="packagingVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePackage" :loading="saving">{{ editPackaging ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>

    <!-- Packaging Detail Dialog -->
    <el-dialog v-model="detailVisible" title="添加包裹明细" width="420px">
      <el-form :model="detailForm" label-width="80px">
        <el-form-item label="包裹号"><el-input-number v-model="detailForm.package_no" :min="1" /></el-form-item>
        <el-form-item label="包裹类型"><el-input v-model="detailForm.package_type" /></el-form-item>
        <el-form-item label="尺寸"><el-input v-model="detailForm.dimensions" placeholder="L×W×H mm" /></el-form-item>
        <el-form-item label="重量(kg)"><el-input-number v-model="detailForm.weight_kg" :min="0" :precision="2" /></el-form-item>
        <el-form-item label="内容物"><el-input v-model="detailForm.contents" type="textarea" :rows="2" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="detailVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveDetail" :loading="saving">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBomStore } from '../stores/bom.store'
import type { BomPanel, BomHardware, ProductColor, PackagingPlan } from '../../preload/index.d'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const bomStore = useBomStore()

const productId = computed(() => route.params.id as string)
const product = ref<Record<string, unknown> | null>(null)
const activeTab = ref('panels')
const saving = ref(false)
const expandedPlans = ref<string[]>([])

const panelTotalQty = computed(() => bomStore.panels.reduce((s, p) => s + (p.quantity || 0), 0))

// Panel state
const panelVisible = ref(false)
const editPanel = ref<BomPanel | null>(null)
const panelForm = reactive({ panel_code: '', panel_name: '', material_type: '', length_mm: 0, width_mm: 0, thickness_mm: 18, quantity: 1, edge_banding: '', grain_direction: '', drilling_notes: '' })

// Hardware state
const hwVisible = ref(false)
const editHw = ref<BomHardware | null>(null)
const hwForm = reactive({ hardware_code: '', hardware_name: '', specification: '', unit: '个', quantity_per_set: 1, unit_cost: 0 })

// Color state
const colorVisible = ref(false)
const editColor = ref<ProductColor | null>(null)
const colorForm = reactive({ color_code: '', color_name: '', is_default: false })

// Packaging state
const packagingVisible = ref(false)
const editPackaging = ref<PackagingPlan | null>(null)
const packagingForm = reactive({ plan_name: '', packages_per_set: 1, total_volume_cbm: 0, total_weight_kg: 0, packaging_materials: '', stacking_notes: '', is_default: false })

// Detail state
const detailVisible = ref(false)
const currentPlanId = ref('')
const detailForm = reactive({ package_no: 1, package_type: '', dimensions: '', weight_kg: 0, contents: '' })

// --- Panel handlers ---
function showPanelDialog(p: BomPanel | null) {
  editPanel.value = p
  if (p) {
    panelForm.panel_code = p.panel_code; panelForm.panel_name = p.panel_name
    panelForm.material_type = p.material_type; panelForm.length_mm = p.length_mm
    panelForm.width_mm = p.width_mm; panelForm.thickness_mm = p.thickness_mm
    panelForm.quantity = p.quantity; panelForm.edge_banding = p.edge_banding || ''
    panelForm.grain_direction = p.grain_direction || ''; panelForm.drilling_notes = p.drilling_notes || ''
  } else {
    Object.assign(panelForm, { panel_code: '', panel_name: '', material_type: '', length_mm: 0, width_mm: 0, thickness_mm: 18, quantity: 1, edge_banding: '', grain_direction: '', drilling_notes: '' })
  }
  panelVisible.value = true
}

async function handleSavePanel() {
  saving.value = true
  try {
    if (editPanel.value) {
      await bomStore.updatePanel(editPanel.value.id, { ...panelForm })
      ElMessage.success('板件已更新')
    } else {
      await bomStore.createPanel({ ...panelForm, product_id: productId.value })
      ElMessage.success('板件已添加')
    }
    panelVisible.value = false
    await bomStore.fetchPanels(productId.value)
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { saving.value = false }
}

async function handleDeletePanel(id: string) {
  try { await bomStore.deletePanel(id); ElMessage.success('已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

// --- Hardware handlers ---
function showHwDialog(h: BomHardware | null) {
  editHw.value = h
  if (h) {
    hwForm.hardware_code = h.hardware_code; hwForm.hardware_name = h.hardware_name
    hwForm.specification = h.specification || ''; hwForm.unit = h.unit
    hwForm.quantity_per_set = h.quantity_per_set; hwForm.unit_cost = h.unit_cost || 0
  } else {
    Object.assign(hwForm, { hardware_code: '', hardware_name: '', specification: '', unit: '个', quantity_per_set: 1, unit_cost: 0 })
  }
  hwVisible.value = true
}

async function handleSaveHw() {
  saving.value = true
  try {
    if (editHw.value) {
      await bomStore.updateHardware(editHw.value.id, { ...hwForm })
      ElMessage.success('五金已更新')
    } else {
      await bomStore.createHardware({ ...hwForm, product_id: productId.value })
      ElMessage.success('五金已添加')
    }
    hwVisible.value = false
    await bomStore.fetchHardware(productId.value)
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { saving.value = false }
}

async function handleDeleteHw(id: string) {
  try { await bomStore.deleteHardware(id); ElMessage.success('已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

// --- Color handlers ---
function showColorDialog(c: ProductColor | null) {
  editColor.value = c
  if (c) {
    colorForm.color_code = c.color_code; colorForm.color_name = c.color_name
    colorForm.is_default = !!c.is_default
  } else {
    Object.assign(colorForm, { color_code: '', color_name: '', is_default: false })
  }
  colorVisible.value = true
}

async function handleSaveColor() {
  saving.value = true
  try {
    if (editColor.value) {
      await bomStore.updateColor(editColor.value.id, { ...colorForm, is_default: colorForm.is_default ? 1 : 0 })
      ElMessage.success('配色已更新')
    } else {
      await bomStore.createColor({ ...colorForm, product_id: productId.value })
      ElMessage.success('配色已添加')
    }
    colorVisible.value = false
    await bomStore.fetchColors(productId.value)
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { saving.value = false }
}

async function handleDeleteColor(id: string) {
  try { await bomStore.deleteColor(id); ElMessage.success('已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

// --- Packaging handlers ---
function showPackagingDialog(p: PackagingPlan | null) {
  editPackaging.value = p
  if (p) {
    packagingForm.plan_name = p.plan_name; packagingForm.packages_per_set = p.packages_per_set
    packagingForm.total_volume_cbm = p.total_volume_cbm || 0; packagingForm.total_weight_kg = p.total_weight_kg || 0
    packagingForm.packaging_materials = p.packaging_materials || ''; packagingForm.stacking_notes = p.stacking_notes || ''
    packagingForm.is_default = !!p.is_default
  } else {
    Object.assign(packagingForm, { plan_name: '', packages_per_set: 1, total_volume_cbm: 0, total_weight_kg: 0, packaging_materials: '', stacking_notes: '', is_default: false })
  }
  packagingVisible.value = true
}

async function handleSavePackage() {
  saving.value = true
  try {
    if (editPackaging.value) {
      await bomStore.updatePackagingPlan(editPackaging.value.id, { ...packagingForm, is_default: packagingForm.is_default ? 1 : 0 })
      ElMessage.success('方案已更新')
    } else {
      await bomStore.createPackagingPlan({ ...packagingForm, product_id: productId.value })
      ElMessage.success('方案已创建')
    }
    packagingVisible.value = false
    await bomStore.fetchPackagingPlans(productId.value)
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { saving.value = false }
}

async function handleDeletePlan(id: string) {
  try { await bomStore.deletePackagingPlan(id); ElMessage.success('已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

function addDetail(planId: string) {
  currentPlanId.value = planId
  detailForm.package_no = (bomStore.packagingDetails[planId]?.length || 0) + 1
  detailForm.package_type = ''; detailForm.dimensions = ''; detailForm.weight_kg = 0; detailForm.contents = ''
  detailVisible.value = true
}

async function handleSaveDetail() {
  saving.value = true
  try {
    await bomStore.addPackagingDetail({ ...detailForm, plan_id: currentPlanId.value })
    ElMessage.success('包裹明细已添加')
    detailVisible.value = false
    await bomStore.fetchPackagingDetails(currentPlanId.value)
  } catch (e) { ElMessage.error((e as Error).message || '添加失败') }
  finally { saving.value = false }
}

async function handleDeleteDetail(id: string, planId: string) {
  try { await bomStore.deletePackagingDetail(id, planId); ElMessage.success('已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

onMounted(async () => {
  product.value = await window.api.productGetById(productId.value)
  await bomStore.fetchAll(productId.value)
  // Auto-expand packaging plans
  expandedPlans.value = bomStore.packagingPlans.map(p => p.id)
  // Auto-fetch details for each plan
  for (const p of bomStore.packagingPlans) {
    await bomStore.fetchPackagingDetails(p.id)
  }
})
</script>

<style lang="scss" scoped>
.page-header { display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-md); }
.page-title { font-size: var(--font-size-h2); font-weight: var(--font-weight-semibold); }
.tab-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-md); }
.tab-summary { font-size: var(--font-size-body); color: var(--color-text-secondary); }
.plan-title { display: flex; align-items: center; gap: var(--space-sm); flex: 1; }
.plan-meta { font-size: var(--font-size-caption); color: var(--color-text-tertiary); font-weight: var(--font-weight-regular); }
.plan-actions { display: flex; gap: var(--space-sm); padding: var(--space-sm) 0; }
</style>
