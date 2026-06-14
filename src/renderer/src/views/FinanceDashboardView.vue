<template>
  <div class="finance-view">
    <!-- Dashboard Summary -->
    <div class="finance-summary">
      <div class="summary-card">
        <div class="summary-label">应收账款</div>
        <div class="summary-value" style="color: var(--color-warning)">¥{{ (dashboard?.totalReceivable || 0).toLocaleString() }}</div>
        <div class="summary-sub">{{ dashboard?.receivableCount || 0 }} 笔</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">应付账款</div>
        <div class="summary-value" style="color: var(--color-danger)">¥{{ (dashboard?.totalPayable || 0).toLocaleString() }}</div>
        <div class="summary-sub">{{ dashboard?.payableCount || 0 }} 笔</div>
      </div>
    </div>

    <el-tabs v-model="activeTab">
      <!-- Receivables Tab -->
      <el-tab-pane label="应收账款" name="receivable">
        <el-table :data="store.receivables" stripe empty-text="暂无应收账款">
          <el-table-column label="关联订单" width="160">
            <template #default="{ row }">{{ row.sales_order_id?.toString().substring(0, 8) }}...</template>
          </el-table-column>
          <el-table-column label="应收金额" width="130">
            <template #default="{ row }">¥{{ (row.amount as number)?.toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="已收金额" width="130">
            <template #default="{ row }">¥{{ (row.received_amount as number || 0).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="余额" width="130">
            <template #default="{ row }">¥{{ ((row.amount as number || 0) - (row.received_amount as number || 0)).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === 'paid' ? 'success' : row.status === 'partial' ? 'warning' : 'danger'" size="small">
                {{ row.status === 'paid' ? '已收' : row.status === 'partial' ? '部分' : '待收' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="due_date" label="到期日" width="110" />
        </el-table>
      </el-tab-pane>

      <!-- Payables Tab -->
      <el-tab-pane label="应付账款" name="payable">
        <el-table :data="store.payables" stripe empty-text="暂无应付账款">
          <el-table-column label="关联采购单" width="160">
            <template #default="{ row }">{{ row.purchase_order_id?.toString().substring(0, 8) }}...</template>
          </el-table-column>
          <el-table-column label="应付金额" width="130">
            <template #default="{ row }">¥{{ (row.amount as number)?.toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="已付金额" width="130">
            <template #default="{ row }">¥{{ (row.paid_amount as number || 0).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="余额" width="130">
            <template #default="{ row }">¥{{ ((row.amount as number || 0) - (row.paid_amount as number || 0)).toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === 'paid' ? 'success' : row.status === 'partial' ? 'warning' : 'danger'" size="small">
                {{ row.status === 'paid' ? '已付' : row.status === 'partial' ? '部分' : '待付' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="due_date" label="到期日" width="110" />
        </el-table>
      </el-tab-pane>

      <!-- Payments Tab -->
      <el-tab-pane label="收付款记录" name="payment">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showPaymentDialog">
            <el-icon><Plus /></el-icon>新增收/付款
          </el-button>
        </div>
        <el-table :data="store.payments" stripe empty-text="暂无收付款记录">
          <el-table-column prop="payment_no" label="凭证号" width="160" />
          <el-table-column label="类型" width="80">
            <template #default="{ row }">
              <el-tag :type="row.payment_type === 'receive' ? 'success' : 'danger'" size="small">
                {{ row.payment_type === 'receive' ? '收款' : '付款' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="金额" width="120">
            <template #default="{ row }">¥{{ (row.amount as number)?.toLocaleString() }}</template>
          </el-table-column>
          <el-table-column prop="payment_method" label="方式" width="80" />
          <el-table-column prop="payment_date" label="日期" width="110" />
          <el-table-column prop="notes" label="备注" min-width="150" />
        </el-table>
      </el-tab-pane>

      <!-- Expenses Tab -->
      <el-tab-pane label="费用管理" name="expense">
        <div class="tab-header">
          <el-button type="primary" size="small" @click="showExpenseDialog(null)">
            <el-icon><Plus /></el-icon>新增费用
          </el-button>
        </div>
        <el-table :data="store.expenses" stripe empty-text="暂无费用记录">
          <el-table-column prop="expense_no" label="凭证号" width="160" />
          <el-table-column prop="expense_type" label="费用类型" width="100" />
          <el-table-column label="金额" width="120">
            <template #default="{ row }">¥{{ (row.amount as number)?.toLocaleString() }}</template>
          </el-table-column>
          <el-table-column prop="expense_date" label="日期" width="110" />
          <el-table-column prop="notes" label="备注" min-width="180" />
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button text size="small" @click="showExpenseDialog(row)">编辑</el-button>
              <el-popconfirm title="确定删除？" @confirm="handleExpenseDelete(row.id as string)">
                <template #reference>
                  <el-button text type="danger" size="small">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- Payment Dialog -->
    <el-dialog v-model="paymentVisible" title="新增收/付款" width="480px">
      <el-form ref="paymentFormRef" :model="paymentForm" label-width="80px">
        <el-form-item label="类型" prop="payment_type">
          <el-radio-group v-model="paymentForm.payment_type">
            <el-radio value="receive">收款</el-radio>
            <el-radio value="pay">付款</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="关联类型">
          <el-select v-model="paymentForm.reference_type" @change="paymentForm.reference_id = ''">
            <el-option v-if="paymentForm.payment_type === 'receive'" label="应收款" value="receivable" />
            <el-option v-if="paymentForm.payment_type === 'pay'" label="应付款" value="payable" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联单据">
          <el-select v-model="paymentForm.reference_id" filterable>
            <el-option v-for="item in paymentRefOptions" :key="item.id" :label="item.label" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="paymentForm.amount" :min="0.01" :precision="2" />
        </el-form-item>
        <el-form-item label="付款方式">
          <el-select v-model="paymentForm.payment_method" clearable>
            <el-option label="银行转账" value="银行转账" />
            <el-option label="现金" value="现金" />
            <el-option label="微信" value="微信" />
            <el-option label="支付宝" value="支付宝" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期" prop="payment_date">
          <el-date-picker v-model="paymentForm.payment_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="paymentForm.notes" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="paymentVisible = false">取消</el-button>
        <el-button type="primary" @click="handlePaymentCreate" :loading="paymentSaving">确认</el-button>
      </template>
    </el-dialog>

    <!-- Expense Dialog -->
    <el-dialog v-model="expenseVisible" :title="editExpense ? '编辑费用' : '新增费用'" width="450px">
      <el-form ref="expenseFormRef" :model="expenseForm" label-width="80px">
        <el-form-item label="费用类型" prop="expense_type">
          <el-select v-model="expenseForm.expense_type">
            <el-option label="运费" value="运费" />
            <el-option label="包装费" value="包装费" />
            <el-option label="仓储费" value="仓储费" />
            <el-option label="办公费" value="办公费" />
            <el-option label="差旅费" value="差旅费" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="expenseForm.amount" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="日期" prop="expense_date">
          <el-date-picker v-model="expenseForm.expense_date" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="expenseForm.notes" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="expenseVisible = false">取消</el-button>
        <el-button type="primary" @click="handleExpenseSave" :loading="expenseSaving">
          {{ editExpense ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useFinanceStore } from '../stores/order.store'
import type { FormInstance } from 'element-plus'
import { ElMessage } from 'element-plus'

const store = useFinanceStore()

const activeTab = ref('receivable')
const paymentVisible = ref(false)
const paymentFormRef = ref<FormInstance>()
const paymentSaving = ref(false)
const expenseVisible = ref(false)
const expenseFormRef = ref<FormInstance>()
const expenseSaving = ref(false)
const editExpense = ref<Record<string, unknown> | null>(null)

const dashboard = computed(() => store.dashboard)

const paymentForm = reactive({
  payment_type: 'receive' as 'receive' | 'pay',
  reference_type: 'receivable',
  reference_id: '',
  amount: 0,
  payment_method: '',
  payment_date: new Date().toISOString().slice(0, 10),
  notes: ''
})

const expenseForm = reactive({
  expense_type: '', amount: 0,
  expense_date: new Date().toISOString().slice(0, 10),
  notes: ''
})

const paymentRefOptions = computed(() => {
  if (paymentForm.reference_type === 'receivable') {
    return store.receivables
      .filter((r: any) => r.status !== 'paid')
      .map((r: any) => ({ id: r.id, label: `应收 ¥${(r.amount - (r.received_amount || 0)).toLocaleString()}` }))
  }
  return store.payables
    .filter((p: any) => p.status !== 'paid')
    .map((p: any) => ({ id: p.id, label: `应付 ¥${(p.amount - (p.paid_amount || 0)).toLocaleString()}` }))
})

watch(() => paymentForm.payment_type, (val) => {
  paymentForm.reference_type = val === 'receive' ? 'receivable' : 'payable'
  paymentForm.reference_id = ''
})

function showPaymentDialog() {
  paymentForm.payment_type = 'receive'
  paymentForm.reference_type = 'receivable'
  paymentForm.reference_id = ''
  paymentForm.amount = 0
  paymentForm.payment_method = ''
  paymentForm.payment_date = new Date().toISOString().slice(0, 10)
  paymentForm.notes = ''
  paymentVisible.value = true
}

async function handlePaymentCreate() {
  paymentSaving.value = true
  try {
    await store.createPayment({
      payment_type: paymentForm.payment_type,
      reference_type: paymentForm.reference_type,
      reference_id: paymentForm.reference_id,
      amount: paymentForm.amount,
      payment_method: paymentForm.payment_method || undefined,
      payment_date: paymentForm.payment_date,
      notes: paymentForm.notes || undefined
    })
    ElMessage.success('收/付款记录创建成功')
    paymentVisible.value = false
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { paymentSaving.value = false }
}

function showExpenseDialog(row: Record<string, unknown> | null) {
  editExpense.value = row
  if (row) {
    expenseForm.expense_type = row.expense_type as string || ''
    expenseForm.amount = row.amount as number || 0
    expenseForm.expense_date = row.expense_date as string || ''
    expenseForm.notes = row.notes as string || ''
  } else {
    expenseForm.expense_type = ''; expenseForm.amount = 0
    expenseForm.expense_date = new Date().toISOString().slice(0, 10)
    expenseForm.notes = ''
  }
  expenseVisible.value = true
}

async function handleExpenseSave() {
  expenseSaving.value = true
  try {
    if (editExpense.value) {
      await store.updateExpense(editExpense.value.id as string, { ...expenseForm })
      ElMessage.success('费用已更新')
    } else {
      await store.createExpense({ ...expenseForm })
      ElMessage.success('费用已创建')
    }
    expenseVisible.value = false
  } catch (e) { ElMessage.error((e as Error).message || '操作失败') }
  finally { expenseSaving.value = false }
}

async function handleExpenseDelete(id: string) {
  try { await store.deleteExpense(id); ElMessage.success('费用已删除') }
  catch (e) { ElMessage.error((e as Error).message || '删除失败') }
}

onMounted(() => { store.fetchAll() })
</script>

<style lang="scss" scoped>
.finance-summary {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}

.summary-card {
  flex: 1;
  padding: var(--space-md) var(--space-lg);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  max-width: 280px;
}

.summary-label {
  font-size: var(--font-size-body);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-xs);
}

.summary-value {
  font-size: var(--font-size-h1);
  font-weight: var(--font-weight-bold);
}

.summary-sub {
  font-size: var(--font-size-caption);
  color: var(--color-text-tertiary);
  margin-top: var(--space-xs);
}

.tab-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: var(--space-md);
}
</style>
