import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Warehouse ====================
export interface WarehouseRow {
  id: string
  name: string
  warehouse_type: 'finished' | 'panel' | 'hardware' | 'return'
  address: string | null
  is_active: number
  created_at: string
}

export const warehouseRepo = {
  findAll(): WarehouseRow[] {
    return getDb().prepare('SELECT * FROM warehouses ORDER BY name').all([]) as unknown as WarehouseRow[]
  },

  findByType(type: string): WarehouseRow[] {
    return getDb().prepare('SELECT * FROM warehouses WHERE warehouse_type = ? AND is_active = 1 ORDER BY name')
      .all([type]) as unknown as WarehouseRow[]
  },

  findById(id: string): WarehouseRow | undefined {
    return getDb().prepare('SELECT * FROM warehouses WHERE id = ?').get([id]) as WarehouseRow | undefined
  },

  create(data: { name: string; warehouse_type: string; address?: string }): WarehouseRow {
    const id = randomUUID()
    getDb().prepare('INSERT INTO warehouses (id, name, warehouse_type, address) VALUES (?, ?, ?, ?)')
      .run([id, data.name, data.warehouse_type, data.address || null])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: { name?: string; address?: string; is_active?: number }): WarehouseRow {
    const sets: string[] = []; const params: unknown[] = []
    if (data.name !== undefined) { sets.push('name = ?'); params.push(data.name) }
    if (data.address !== undefined) { sets.push('address = ?'); params.push(data.address) }
    if (data.is_active !== undefined) { sets.push('is_active = ?'); params.push(data.is_active) }
    if (sets.length) { params.push(id); getDb().prepare(`UPDATE warehouses SET ${sets.join(', ')} WHERE id = ?`).run(params); saveDatabase() }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM warehouses WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Storage Locations ====================
export interface StorageLocationRow {
  id: string
  warehouse_id: string
  location_code: string
}

export const locationRepo = {
  findByWarehouse(warehouseId: string): StorageLocationRow[] {
    return getDb().prepare('SELECT * FROM storage_locations WHERE warehouse_id = ? ORDER BY location_code')
      .all([warehouseId]) as unknown as StorageLocationRow[]
  },

  findById(id: string): StorageLocationRow | undefined {
    return getDb().prepare('SELECT * FROM storage_locations WHERE id = ?').get([id]) as StorageLocationRow | undefined
  },

  create(data: { warehouse_id: string; location_code: string }): StorageLocationRow {
    const id = randomUUID()
    getDb().prepare('INSERT INTO storage_locations (id, warehouse_id, location_code) VALUES (?, ?, ?)')
      .run([id, data.warehouse_id, data.location_code])
    saveDatabase()
    return getDb().prepare('SELECT * FROM storage_locations WHERE id = ?').get([id]) as unknown as StorageLocationRow
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM storage_locations WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Finished Goods Inventory ====================
export interface InventoryFinishedRow {
  id: string
  product_id: string
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
  last_cost_price: number | null
}

export const inventoryFinishedRepo = {
  findAll(warehouseId?: string): InventoryFinishedRow[] {
    let sql = 'SELECT * FROM inventory_finished WHERE 1=1'
    const params: unknown[] = []
    if (warehouseId) { sql += ' AND warehouse_id = ?'; params.push(warehouseId) }
    return getDb().prepare(sql).all(params) as unknown as InventoryFinishedRow[]
  },

  findByProduct(productId: string): InventoryFinishedRow[] {
    return getDb().prepare('SELECT * FROM inventory_finished WHERE product_id = ?')
      .all([productId]) as unknown as InventoryFinishedRow[]
  },

  findOne(productId: string, warehouseId: string): InventoryFinishedRow | undefined {
    return getDb().prepare('SELECT * FROM inventory_finished WHERE product_id = ? AND warehouse_id = ?')
      .get([productId, warehouseId]) as InventoryFinishedRow | undefined
  },

  getOrCreate(productId: string, warehouseId: string): InventoryFinishedRow {
    const existing = this.findOne(productId, warehouseId)
    if (existing) return existing
    const id = randomUUID()
    getDb().prepare('INSERT INTO inventory_finished (id, product_id, warehouse_id) VALUES (?, ?, ?)')
      .run([id, productId, warehouseId])
    saveDatabase()
    return this.findOne(productId, warehouseId)!
  },

  lock(productId: string, warehouseId: string, qty: number): void {
    this.getOrCreate(productId, warehouseId)
    getDb().prepare('UPDATE inventory_finished SET locked_quantity = locked_quantity + ? WHERE product_id = ? AND warehouse_id = ?')
      .run([qty, productId, warehouseId])
    saveDatabase()
  },

  unlock(productId: string, warehouseId: string, qty: number): void {
    getDb().prepare(`UPDATE inventory_finished SET locked_quantity = MAX(0, locked_quantity - ?)
      WHERE product_id = ? AND warehouse_id = ?`).run([qty, productId, warehouseId])
    saveDatabase()
  },

  increase(productId: string, warehouseId: string, qty: number, unitCost?: number): void {
    this.getOrCreate(productId, warehouseId)
    const sets = ['quantity = quantity + ?']
    const params: unknown[] = [qty]
    if (unitCost !== undefined) { sets.push('last_cost_price = ?'); params.push(unitCost) }
    params.push(productId, warehouseId)
    getDb().prepare(`UPDATE inventory_finished SET ${sets.join(', ')} WHERE product_id = ? AND warehouse_id = ?`).run(params)
    saveDatabase()
  },

  decrease(productId: string, warehouseId: string, qty: number): void {
    this.getOrCreate(productId, warehouseId)
    getDb().prepare(`UPDATE inventory_finished SET quantity = MAX(0, quantity - ?),
      locked_quantity = MAX(0, locked_quantity - ?) WHERE product_id = ? AND warehouse_id = ?`)
      .run([qty, qty, productId, warehouseId])
    saveDatabase()
  },

  updateLocation(productId: string, warehouseId: string, locationId: string | null): void {
    getDb().prepare('UPDATE inventory_finished SET location_id = ? WHERE product_id = ? AND warehouse_id = ?')
      .run([locationId, productId, warehouseId])
    saveDatabase()
  },

  setSafetyStock(productId: string, warehouseId: string, qty: number): void {
    this.getOrCreate(productId, warehouseId)
    getDb().prepare('UPDATE inventory_finished SET safety_stock = ? WHERE product_id = ? AND warehouse_id = ?')
      .run([qty, productId, warehouseId])
    saveDatabase()
  },

  getLowStock(): InventoryFinishedRow[] {
    return getDb().prepare('SELECT * FROM inventory_finished WHERE quantity <= safety_stock')
      .all([]) as unknown as InventoryFinishedRow[]
  }
}

// ==================== Panel Inventory ====================
export interface InventoryPanelRow {
  id: string
  panel_code: string
  material_type: string
  length_mm: number
  width_mm: number
  thickness_mm: number
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
}

export const inventoryPanelRepo = {
  findAll(warehouseId?: string): InventoryPanelRow[] {
    let sql = 'SELECT * FROM inventory_panels WHERE 1=1'
    const params: unknown[] = []
    if (warehouseId) { sql += ' AND warehouse_id = ?'; params.push(warehouseId) }
    return getDb().prepare(sql).all(params) as unknown as InventoryPanelRow[]
  },

  findOne(panelCode: string, materialType: string, l: number, w: number, t: number, warehouseId: string): InventoryPanelRow | undefined {
    return getDb().prepare(
      'SELECT * FROM inventory_panels WHERE panel_code = ? AND material_type = ? AND length_mm = ? AND width_mm = ? AND thickness_mm = ? AND warehouse_id = ?'
    ).get([panelCode, materialType, l, w, t, warehouseId]) as InventoryPanelRow | undefined
  },

  getOrCreate(panelCode: string, materialType: string, l: number, w: number, t: number, warehouseId: string): InventoryPanelRow {
    const existing = this.findOne(panelCode, materialType, l, w, t, warehouseId)
    if (existing) return existing
    const id = randomUUID()
    getDb().prepare(`INSERT INTO inventory_panels (id, panel_code, material_type, length_mm, width_mm, thickness_mm, warehouse_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run([id, panelCode, materialType, l, w, t, warehouseId])
    saveDatabase()
    return this.findOne(panelCode, materialType, l, w, t, warehouseId)!
  },

  increase(panelCode: string, materialType: string, l: number, w: number, t: number, warehouseId: string, qty: number): void {
    this.getOrCreate(panelCode, materialType, l, w, t, warehouseId)
    getDb().prepare(`UPDATE inventory_panels SET quantity = quantity + ? WHERE
      panel_code = ? AND material_type = ? AND length_mm = ? AND width_mm = ? AND thickness_mm = ? AND warehouse_id = ?`)
      .run([qty, panelCode, materialType, l, w, t, warehouseId])
    saveDatabase()
  },

  decrease(panelCode: string, materialType: string, l: number, w: number, t: number, warehouseId: string, qty: number): void {
    getDb().prepare(`UPDATE inventory_panels SET quantity = MAX(0, quantity - ?),
      locked_quantity = MAX(0, locked_quantity - ?) WHERE
      panel_code = ? AND material_type = ? AND length_mm = ? AND width_mm = ? AND thickness_mm = ? AND warehouse_id = ?`)
      .run([qty, qty, panelCode, materialType, l, w, t, warehouseId])
    saveDatabase()
  },

  getLowStock(): InventoryPanelRow[] {
    return getDb().prepare('SELECT * FROM inventory_panels WHERE quantity <= safety_stock AND safety_stock > 0')
      .all([]) as unknown as InventoryPanelRow[]
  }
}

// ==================== Hardware Inventory ====================
export interface InventoryHardwareRow {
  id: string
  hardware_code: string
  hardware_name: string
  specification: string | null
  unit: string
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
}

export const inventoryHardwareRepo = {
  findAll(warehouseId?: string): InventoryHardwareRow[] {
    let sql = 'SELECT * FROM inventory_hardware WHERE 1=1'
    const params: unknown[] = []
    if (warehouseId) { sql += ' AND warehouse_id = ?'; params.push(warehouseId) }
    return getDb().prepare(sql).all(params) as unknown as InventoryHardwareRow[]
  },

  findOne(hardwareCode: string, warehouseId: string): InventoryHardwareRow | undefined {
    return getDb().prepare('SELECT * FROM inventory_hardware WHERE hardware_code = ? AND warehouse_id = ?')
      .get([hardwareCode, warehouseId]) as InventoryHardwareRow | undefined
  },

  getOrCreate(hardwareCode: string, hardwareName: string, warehouseId: string): InventoryHardwareRow {
    const existing = this.findOne(hardwareCode, warehouseId)
    if (existing) return existing
    const id = randomUUID()
    getDb().prepare(`INSERT INTO inventory_hardware (id, hardware_code, hardware_name, warehouse_id)
      VALUES (?, ?, ?, ?)`).run([id, hardwareCode, hardwareName, warehouseId])
    saveDatabase()
    return this.findOne(hardwareCode, warehouseId)!
  },

  increase(hardwareCode: string, hardwareName: string, warehouseId: string, qty: number): void {
    this.getOrCreate(hardwareCode, hardwareName, warehouseId)
    getDb().prepare('UPDATE inventory_hardware SET quantity = quantity + ?, hardware_name = ? WHERE hardware_code = ? AND warehouse_id = ?')
      .run([qty, hardwareName, hardwareCode, warehouseId])
    saveDatabase()
  },

  decrease(hardwareCode: string, warehouseId: string, qty: number): void {
    getDb().prepare(`UPDATE inventory_hardware SET quantity = MAX(0, quantity - ?),
      locked_quantity = MAX(0, locked_quantity - ?) WHERE hardware_code = ? AND warehouse_id = ?`)
      .run([qty, qty, hardwareCode, warehouseId])
    saveDatabase()
  },

  getLowStock(): InventoryHardwareRow[] {
    return getDb().prepare('SELECT * FROM inventory_hardware WHERE quantity <= safety_stock AND safety_stock > 0')
      .all([]) as unknown as InventoryHardwareRow[]
  }
}

// ==================== Stock Transactions ====================
export interface StockTransactionRow {
  id: string
  transaction_no: string
  transaction_type: string
  warehouse_id: string
  reference_type: string | null
  reference_id: string | null
  operator_id: string | null
  notes: string | null
  created_at: string
}

export interface StockTransactionItemRow {
  id: string
  transaction_id: string
  inventory_type: 'finished' | 'panel' | 'hardware'
  item_id: string
  quantity: number
  unit_cost: number | null
  location_id: string | null
  notes: string | null
}

let txSeq = 0
function generateTransactionNo(): string {
  txSeq++
  const now = new Date()
  const ds = now.toISOString().slice(0, 10).replace(/-/g, '')
  const seq = String(txSeq).padStart(3, '0')
  return `IO-${ds}-${seq}`
}

export const stockTransactionRepo = {
  findAll(limit = 100): StockTransactionRow[] {
    return getDb().prepare('SELECT * FROM stock_transactions ORDER BY created_at DESC LIMIT ?')
      .all([limit]) as unknown as StockTransactionRow[]
  },

  findById(id: string): StockTransactionRow | undefined {
    return getDb().prepare('SELECT * FROM stock_transactions WHERE id = ?').get([id]) as StockTransactionRow | undefined
  },

  getItems(transactionId: string): StockTransactionItemRow[] {
    return getDb().prepare('SELECT * FROM stock_transaction_items WHERE transaction_id = ?')
      .all([transactionId]) as unknown as StockTransactionItemRow[]
  },

  create(data: {
    transaction_type: string
    warehouse_id: string
    reference_type?: string
    reference_id?: string
    operator_id?: string
    notes?: string
  }): StockTransactionRow {
    const id = randomUUID()
    const no = generateTransactionNo()
    getDb().prepare(`INSERT INTO stock_transactions (id, transaction_no, transaction_type, warehouse_id, reference_type, reference_id, operator_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, no, data.transaction_type, data.warehouse_id,
        data.reference_type || null, data.reference_id || null,
        data.operator_id || null, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  addItem(data: {
    transaction_id: string
    inventory_type: 'finished' | 'panel' | 'hardware'
    item_id: string
    quantity: number
    unit_cost?: number
    location_id?: string
    notes?: string
  }): StockTransactionItemRow {
    const id = randomUUID()
    getDb().prepare(`INSERT INTO stock_transaction_items (id, transaction_id, inventory_type, item_id, quantity, unit_cost, location_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.transaction_id, data.inventory_type, data.item_id, data.quantity,
        data.unit_cost ?? null, data.location_id || null, data.notes || null])
    saveDatabase()
    return getDb().prepare('SELECT * FROM stock_transaction_items WHERE id = ?').get([id]) as unknown as StockTransactionItemRow
  }
}
