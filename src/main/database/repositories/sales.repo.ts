import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Sales Order ====================
export interface SalesOrderRow {
  id: string; order_no: string; customer_id: string; order_date: string
  delivery_date: string | null; order_status: string
  total_amount: number; deposit_amount: number; payment_status: string
  salesperson_id: string | null; notes: string | null
  created_at: string; updated_at: string
}

export interface SalesOrderItemRow {
  id: string; order_id: string; product_id: string; color_id: string | null
  quantity: number; unit_price: number; discount: number; line_total: number
  delivered_quantity: number; notes: string | null
}

let soSeq = 0
function genSONo(): string {
  soSeq++; const ds = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `SO-${ds}-${String(soSeq).padStart(3, '0')}`
}

export const salesOrderRepo = {
  findAll(): SalesOrderRow[] {
    return getDb().prepare('SELECT * FROM sales_orders ORDER BY created_at DESC').all([]) as unknown as SalesOrderRow[]
  },

  findById(id: string): SalesOrderRow | undefined {
    return getDb().prepare('SELECT * FROM sales_orders WHERE id = ?').get([id]) as SalesOrderRow | undefined
  },

  findByCustomer(customerId: string): SalesOrderRow[] {
    return getDb().prepare('SELECT * FROM sales_orders WHERE customer_id = ? ORDER BY created_at DESC')
      .all([customerId]) as unknown as SalesOrderRow[]
  },

  getItems(orderId: string): SalesOrderItemRow[] {
    return getDb().prepare('SELECT * FROM sales_order_items WHERE order_id = ?')
      .all([orderId]) as unknown as SalesOrderItemRow[]
  },

  create(data: {
    customer_id: string; order_date: string; delivery_date?: string
    salesperson_id?: string; notes?: string
  }): SalesOrderRow {
    const id = randomUUID(); const no = genSONo()
    getDb().prepare(`INSERT INTO sales_orders (id, order_no, customer_id, order_date, delivery_date, salesperson_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.customer_id, data.order_date, data.delivery_date || null,
        data.salesperson_id || null, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  addItem(data: {
    order_id: string; product_id: string; color_id?: string
    quantity: number; unit_price: number; discount?: number; notes?: string
  }): SalesOrderItemRow {
    const id = randomUUID()
    const lineTotal = data.quantity * data.unit_price * (data.discount ?? 1)
    getDb().prepare(`INSERT INTO sales_order_items (id, order_id, product_id, color_id, quantity, unit_price, discount, line_total, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.order_id, data.product_id, data.color_id || null, data.quantity,
        data.unit_price, data.discount ?? 1, lineTotal, data.notes || null])
    this.recalcTotal(data.order_id)
    saveDatabase()
    return getDb().prepare('SELECT * FROM sales_order_items WHERE id = ?').get([id]) as unknown as SalesOrderItemRow
  },

  updateItem(id: string, data: { quantity?: number; unit_price?: number; discount?: number; notes?: string }): void {
    const sets: string[] = []; const params: unknown[] = []
    if (data.quantity !== undefined) { sets.push('quantity = ?'); params.push(data.quantity) }
    if (data.unit_price !== undefined) { sets.push('unit_price = ?'); params.push(data.unit_price) }
    if (data.discount !== undefined) { sets.push('discount = ?'); params.push(data.discount) }
    if (data.notes !== undefined) { sets.push('notes = ?'); params.push(data.notes) }
    if (sets.length) {
      params.push(id)
      getDb().prepare(`UPDATE sales_order_items SET ${sets.join(', ')} WHERE id = ?`).run(params)
      // Recalc line_total
      const item = getDb().prepare('SELECT * FROM sales_order_items WHERE id = ?').get([id]) as SalesOrderItemRow | undefined
      if (item) {
        const lt = (data.quantity ?? item.quantity) * (data.unit_price ?? item.unit_price) * (data.discount ?? item.discount)
        getDb().prepare('UPDATE sales_order_items SET line_total = ? WHERE id = ?').run([lt, id])
        this.recalcTotal(item.order_id)
      }
      saveDatabase()
    }
  },

  removeItem(id: string): void {
    const item = getDb().prepare('SELECT order_id FROM sales_order_items WHERE id = ?').get([id]) as { order_id: string } | undefined
    if (item) {
      getDb().prepare('DELETE FROM sales_order_items WHERE id = ?').run([id])
      this.recalcTotal(item.order_id)
      saveDatabase()
    }
  },

  recalcTotal(orderId: string): void {
    const result = getDb().prepare('SELECT COALESCE(SUM(line_total), 0) as total FROM sales_order_items WHERE order_id = ?')
      .get([orderId]) as { total: number }
    getDb().prepare("UPDATE sales_orders SET total_amount = ?, updated_at = datetime('now','localtime') WHERE id = ?")
      .run([result.total, orderId])
  },

  updateStatus(id: string, status: string): void {
    getDb().prepare("UPDATE sales_orders SET order_status = ?, updated_at = datetime('now','localtime') WHERE id = ?")
      .run([status, id])
    saveDatabase()
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM sales_orders WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Delivery ====================
export interface DeliveryOrderRow {
  id: string; delivery_no: string; sales_order_id: string; delivery_date: string
  delivery_status: string; logistics_company: string | null; tracking_no: string | null
  freight_amount: number; notes: string | null; created_at: string
}

let delSeq = 0
function genDelNo(): string {
  delSeq++; const ds = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `DL-${ds}-${String(delSeq).padStart(3, '0')}`
}

export const deliveryRepo = {
  findAll(): DeliveryOrderRow[] {
    return getDb().prepare('SELECT * FROM delivery_orders ORDER BY created_at DESC').all([]) as unknown as DeliveryOrderRow[]
  },

  findBySalesOrder(salesOrderId: string): DeliveryOrderRow[] {
    return getDb().prepare('SELECT * FROM delivery_orders WHERE sales_order_id = ? ORDER BY created_at DESC')
      .all([salesOrderId]) as unknown as DeliveryOrderRow[]
  },

  findById(id: string): DeliveryOrderRow | undefined {
    return getDb().prepare('SELECT * FROM delivery_orders WHERE id = ?').get([id]) as DeliveryOrderRow | undefined
  },

  getItems(deliveryId: string) {
    return getDb().prepare('SELECT * FROM delivery_items WHERE delivery_id = ?')
      .all([deliveryId]) as unknown as Array<{ id: string; delivery_id: string; order_item_id: string; quantity: number; warehouse_id: string }>
  },

  create(data: {
    sales_order_id: string; delivery_date: string; logistics_company?: string
    tracking_no?: string; freight_amount?: number; notes?: string
  }): DeliveryOrderRow {
    const id = randomUUID(); const no = genDelNo()
    getDb().prepare(`INSERT INTO delivery_orders (id, delivery_no, sales_order_id, delivery_date, logistics_company, tracking_no, freight_amount, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.sales_order_id, data.delivery_date, data.logistics_company || null,
        data.tracking_no || null, data.freight_amount ?? 0, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  addItem(data: { delivery_id: string; order_item_id: string; quantity: number; warehouse_id: string }) {
    const id = randomUUID()
    getDb().prepare('INSERT INTO delivery_items (id, delivery_id, order_item_id, quantity, warehouse_id) VALUES (?, ?, ?, ?, ?)')
      .run([id, data.delivery_id, data.order_item_id, data.quantity, data.warehouse_id])
    // Update sales_order_items delivered_quantity
    getDb().prepare('UPDATE sales_order_items SET delivered_quantity = delivered_quantity + ? WHERE id = ?')
      .run([data.quantity, data.order_item_id])
    saveDatabase()
    return getDb().prepare('SELECT * FROM delivery_items WHERE id = ?').get([id])
  },

  updateStatus(id: string, status: string): void {
    getDb().prepare('UPDATE delivery_orders SET delivery_status = ? WHERE id = ?').run([status, id])
    saveDatabase()
  }
}
