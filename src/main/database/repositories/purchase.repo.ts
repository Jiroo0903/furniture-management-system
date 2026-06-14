import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Purchase Order ====================
export interface PurchaseOrderRow {
  id: string; order_no: string; supplier_id: string; order_date: string
  expected_date: string | null; order_status: string
  total_amount: number; paid_amount: number; payment_status: string
  purchaser_id: string | null; source_type: string | null; notes: string | null
  created_at: string; updated_at: string
}

export interface PurchaseOrderItemRow {
  id: string; order_id: string; material_type: string; material_code: string
  material_name: string; specification: string | null; unit: string | null
  quantity: number; unit_price: number; received_quantity: number; line_total: number
}

let poSeq = 0
function genPONo(): string {
  poSeq++; const ds = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PO-${ds}-${String(poSeq).padStart(3, '0')}`
}

export const purchaseOrderRepo = {
  findAll(): PurchaseOrderRow[] {
    return getDb().prepare('SELECT * FROM purchase_orders ORDER BY created_at DESC').all([]) as unknown as PurchaseOrderRow[]
  },

  findById(id: string): PurchaseOrderRow | undefined {
    return getDb().prepare('SELECT * FROM purchase_orders WHERE id = ?').get([id]) as PurchaseOrderRow | undefined
  },

  findBySupplier(supplierId: string): PurchaseOrderRow[] {
    return getDb().prepare('SELECT * FROM purchase_orders WHERE supplier_id = ? ORDER BY created_at DESC')
      .all([supplierId]) as unknown as PurchaseOrderRow[]
  },

  getItems(orderId: string): PurchaseOrderItemRow[] {
    return getDb().prepare('SELECT * FROM purchase_order_items WHERE order_id = ?')
      .all([orderId]) as unknown as PurchaseOrderItemRow[]
  },

  create(data: {
    supplier_id: string; order_date: string; expected_date?: string
    purchaser_id?: string; source_type?: string; notes?: string
  }): PurchaseOrderRow {
    const id = randomUUID(); const no = genPONo()
    getDb().prepare(`INSERT INTO purchase_orders (id, order_no, supplier_id, order_date, expected_date, purchaser_id, source_type, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.supplier_id, data.order_date, data.expected_date || null,
        data.purchaser_id || null, data.source_type || null, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  addItem(data: {
    order_id: string; material_type: string; material_code: string
    material_name: string; specification?: string; unit?: string
    quantity: number; unit_price: number
  }): PurchaseOrderItemRow {
    const id = randomUUID()
    const lt = data.quantity * data.unit_price
    getDb().prepare(`INSERT INTO purchase_order_items (id, order_id, material_type, material_code, material_name, specification, unit, quantity, unit_price, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.order_id, data.material_type, data.material_code, data.material_name,
        data.specification || null, data.unit || null, data.quantity, data.unit_price, lt])
    this.recalcTotal(data.order_id)
    saveDatabase()
    return getDb().prepare('SELECT * FROM purchase_order_items WHERE id = ?').get([id]) as unknown as PurchaseOrderItemRow
  },

  removeItem(id: string): void {
    const item = getDb().prepare('SELECT order_id FROM purchase_order_items WHERE id = ?').get([id]) as { order_id: string } | undefined
    if (item) {
      getDb().prepare('DELETE FROM purchase_order_items WHERE id = ?').run([id])
      this.recalcTotal(item.order_id)
      saveDatabase()
    }
  },

  recalcTotal(orderId: string): void {
    const r = getDb().prepare('SELECT COALESCE(SUM(line_total), 0) as total FROM purchase_order_items WHERE order_id = ?')
      .get([orderId]) as { total: number }
    getDb().prepare("UPDATE purchase_orders SET total_amount = ?, updated_at = datetime('now','localtime') WHERE id = ?")
      .run([r.total, orderId])
  },

  receiveItem(id: string, qty: number): void {
    getDb().prepare('UPDATE purchase_order_items SET received_quantity = received_quantity + ? WHERE id = ?').run([qty, id])
    saveDatabase()
  },

  updateStatus(id: string, status: string): void {
    getDb().prepare("UPDATE purchase_orders SET order_status = ?, updated_at = datetime('now','localtime') WHERE id = ?")
      .run([status, id])
    saveDatabase()
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM purchase_orders WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Supplier Prices ====================
export interface SupplierPriceRow {
  id: string; supplier_id: string; material_type: string; material_code: string
  unit: string | null; unit_price: number; min_order_qty: number | null
  lead_time_days: number | null; effective_from: string | null; effective_to: string | null
  is_current: number; created_at: string
}

export const supplierPriceRepo = {
  findBySupplier(supplierId: string): SupplierPriceRow[] {
    return getDb().prepare('SELECT * FROM supplier_prices WHERE supplier_id = ? AND is_current = 1 ORDER BY material_code')
      .all([supplierId]) as unknown as SupplierPriceRow[]
  },

  findByMaterial(materialCode: string): SupplierPriceRow[] {
    return getDb().prepare('SELECT * FROM supplier_prices WHERE material_code = ? AND is_current = 1 ORDER BY unit_price')
      .all([materialCode]) as unknown as SupplierPriceRow[]
  },

  create(data: { supplier_id: string; material_type: string; material_code: string; unit?: string; unit_price: number; min_order_qty?: number; lead_time_days?: number }): SupplierPriceRow {
    const id = randomUUID()
    getDb().prepare(`INSERT INTO supplier_prices (id, supplier_id, material_type, material_code, unit, unit_price, min_order_qty, lead_time_days)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.supplier_id, data.material_type, data.material_code, data.unit || null, data.unit_price, data.min_order_qty ?? null, data.lead_time_days ?? null])
    saveDatabase()
    return getDb().prepare('SELECT * FROM supplier_prices WHERE id = ?').get([id]) as unknown as SupplierPriceRow
  },

  update(id: string, data: { unit_price?: number; min_order_qty?: number; lead_time_days?: number; is_current?: number }): void {
    const sets: string[] = []; const params: unknown[] = []
    if (data.unit_price !== undefined) { sets.push('unit_price = ?'); params.push(data.unit_price) }
    if (data.min_order_qty !== undefined) { sets.push('min_order_qty = ?'); params.push(data.min_order_qty) }
    if (data.lead_time_days !== undefined) { sets.push('lead_time_days = ?'); params.push(data.lead_time_days) }
    if (data.is_current !== undefined) { sets.push('is_current = ?'); params.push(data.is_current) }
    if (sets.length) { params.push(id); getDb().prepare(`UPDATE supplier_prices SET ${sets.join(', ')} WHERE id = ?`).run(params); saveDatabase() }
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM supplier_prices WHERE id = ?').run([id])
    saveDatabase()
  }
}
