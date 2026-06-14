import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Receivables ====================
export const receivableRepo = {
  findByOrder(salesOrderId: string) {
    return getDb().prepare('SELECT * FROM receivables WHERE sales_order_id = ?').get([salesOrderId])
  },

  findAll() {
    return getDb().prepare('SELECT * FROM receivables ORDER BY created_at DESC').all([])
  },

  create(data: { sales_order_id: string; amount: number; due_date?: string }) {
    const id = randomUUID()
    getDb().prepare('INSERT INTO receivables (id, sales_order_id, amount, due_date) VALUES (?, ?, ?, ?)')
      .run([id, data.sales_order_id, data.amount, data.due_date || null])
    saveDatabase()
  },

  receive(receivableId: string, amount: number): void {
    getDb().prepare('UPDATE receivables SET received_amount = received_amount + ? WHERE id = ?').run([amount, receivableId])
    const r = getDb().prepare('SELECT * FROM receivables WHERE id = ?').get([receivableId]) as any
    if (r) {
      const st = r.received_amount >= r.amount ? 'paid' : r.received_amount > 0 ? 'partial' : 'pending'
      getDb().prepare('UPDATE receivables SET status = ? WHERE id = ?').run([st, receivableId])
    }
    saveDatabase()
  }
}

// ==================== Payables ====================
export const payableRepo = {
  findByOrder(purchaseOrderId: string) {
    return getDb().prepare('SELECT * FROM payables WHERE purchase_order_id = ?').get([purchaseOrderId])
  },

  findAll() {
    return getDb().prepare('SELECT * FROM payables ORDER BY created_at DESC').all([])
  },

  create(data: { purchase_order_id: string; amount: number; due_date?: string }) {
    const id = randomUUID()
    getDb().prepare('INSERT INTO payables (id, purchase_order_id, amount, due_date) VALUES (?, ?, ?, ?)')
      .run([id, data.purchase_order_id, data.amount, data.due_date || null])
    saveDatabase()
  },

  pay(payableId: string, amount: number): void {
    getDb().prepare('UPDATE payables SET paid_amount = paid_amount + ? WHERE id = ?').run([amount, payableId])
    const r = getDb().prepare('SELECT * FROM payables WHERE id = ?').get([payableId]) as any
    if (r) {
      const st = r.paid_amount >= r.amount ? 'paid' : r.paid_amount > 0 ? 'partial' : 'pending'
      getDb().prepare('UPDATE payables SET status = ? WHERE id = ?').run([st, payableId])
    }
    saveDatabase()
  }
}

// ==================== Payments ====================
let paySeq = 0
function genPayNo(): string {
  paySeq++; const ds = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PM-${ds}-${String(paySeq).padStart(3, '0')}`
}

export const paymentRepo = {
  findAll() {
    return getDb().prepare('SELECT * FROM payments ORDER BY created_at DESC').all([])
  },

  create(data: {
    payment_type: 'receive' | 'pay'
    reference_type: string; reference_id: string
    amount: number; payment_method?: string; payment_date: string
    recorded_by?: string; notes?: string
  }) {
    const id = randomUUID(); const no = genPayNo()
    getDb().prepare(`INSERT INTO payments (id, payment_no, payment_type, reference_type, reference_id, amount, payment_method, payment_date, recorded_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.payment_type, data.reference_type, data.reference_id,
        data.amount, data.payment_method || null, data.payment_date, data.recorded_by || null, data.notes || null])
    saveDatabase()
    return getDb().prepare('SELECT * FROM payments WHERE id = ?').get([id])
  }
}

// ==================== Expenses ====================
let expSeq = 0
function genExpNo(): string {
  expSeq++; const ds = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `EX-${ds}-${String(expSeq).padStart(3, '0')}`
}

export const expenseRepo = {
  findAll() {
    return getDb().prepare('SELECT * FROM expenses ORDER BY expense_date DESC').all([])
  },

  create(data: {
    expense_type: string; amount: number; expense_date: string
    related_order_type?: string; related_order_id?: string
    recorded_by?: string; notes?: string
  }) {
    const id = randomUUID(); const no = genExpNo()
    getDb().prepare(`INSERT INTO expenses (id, expense_no, expense_type, amount, expense_date, related_order_type, related_order_id, recorded_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.expense_type, data.amount, data.expense_date,
        data.related_order_type || null, data.related_order_id || null,
        data.recorded_by || null, data.notes || null])
    saveDatabase()
    return getDb().prepare('SELECT * FROM expenses WHERE id = ?').get([id])
  },

  update(id: string, data: { expense_type?: string; amount?: number; expense_date?: string; notes?: string }) {
    const sets: string[] = []; const params: unknown[] = []
    if (data.expense_type !== undefined) { sets.push('expense_type = ?'); params.push(data.expense_type) }
    if (data.amount !== undefined) { sets.push('amount = ?'); params.push(data.amount) }
    if (data.expense_date !== undefined) { sets.push('expense_date = ?'); params.push(data.expense_date) }
    if (data.notes !== undefined) { sets.push('notes = ?'); params.push(data.notes) }
    if (sets.length) { params.push(id); getDb().prepare(`UPDATE expenses SET ${sets.join(', ')} WHERE id = ?`).run(params); saveDatabase() }
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM expenses WHERE id = ?').run([id])
    saveDatabase()
  }
}
