import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Customer ====================
export interface CustomerRow {
  id: string
  customer_code: string
  customer_name: string
  contact_person: string | null
  phone: string | null
  address: string | null
  customer_type: 'dealer' | 'retail' | 'project' | 'export' | null
  payment_terms: string | null
  credit_limit: number | null
  notes: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export const customerRepo = {
  findAll(): CustomerRow[] {
    return getDb().prepare('SELECT * FROM customers ORDER BY customer_code').all([]) as unknown as CustomerRow[]
  },

  findById(id: string): CustomerRow | undefined {
    return getDb().prepare('SELECT * FROM customers WHERE id = ?').get([id]) as CustomerRow | undefined
  },

  search(query: string): CustomerRow[] {
    const like = `%${query}%`
    return getDb().prepare(
      'SELECT * FROM customers WHERE customer_name LIKE ? OR customer_code LIKE ? OR contact_person LIKE ? OR phone LIKE ? ORDER BY customer_code'
    ).all([like, like, like, like]) as unknown as CustomerRow[]
  },

  create(data: {
    customer_code: string
    customer_name: string
    contact_person?: string
    phone?: string
    address?: string
    customer_type?: string
    payment_terms?: string
    credit_limit?: number
    notes?: string
  }): CustomerRow {
    const id = randomUUID()
    getDb().prepare(`INSERT INTO customers (id, customer_code, customer_name, contact_person, phone, address,
      customer_type, payment_terms, credit_limit, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.customer_code, data.customer_name, data.contact_person || null,
        data.phone || null, data.address || null, data.customer_type || null,
        data.payment_terms || null, data.credit_limit ?? null, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<CustomerRow, 'id' | 'created_at'>>): CustomerRow {
    const sets: string[] = []; const params: unknown[] = []
    const fields = ['customer_code', 'customer_name', 'contact_person', 'phone', 'address',
      'customer_type', 'payment_terms', 'credit_limit', 'notes', 'is_active']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) { sets.push(`${f} = ?`); params.push((data as Record<string, unknown>)[f]) }
    }
    if (sets.length) { sets.push("updated_at = datetime('now','localtime')"); params.push(id)
      getDb().prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`).run(params); saveDatabase() }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM customers WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Supplier ====================
export interface SupplierRow {
  id: string
  supplier_code: string
  supplier_name: string
  supplier_type: 'panel' | 'hardware' | 'packaging' | 'logistics' | 'other' | null
  contact_person: string | null
  phone: string | null
  address: string | null
  payment_terms: string | null
  is_active: number
  notes: string | null
  created_at: string
  updated_at: string
}

export const supplierRepo = {
  findAll(): SupplierRow[] {
    return getDb().prepare('SELECT * FROM suppliers ORDER BY supplier_code').all([]) as unknown as SupplierRow[]
  },

  findById(id: string): SupplierRow | undefined {
    return getDb().prepare('SELECT * FROM suppliers WHERE id = ?').get([id]) as SupplierRow | undefined
  },

  findByType(type: string): SupplierRow[] {
    return getDb().prepare('SELECT * FROM suppliers WHERE supplier_type = ? AND is_active = 1 ORDER BY supplier_code')
      .all([type]) as unknown as SupplierRow[]
  },

  search(query: string): SupplierRow[] {
    const like = `%${query}%`
    return getDb().prepare(
      'SELECT * FROM suppliers WHERE supplier_name LIKE ? OR supplier_code LIKE ? OR contact_person LIKE ? ORDER BY supplier_code'
    ).all([like, like, like]) as unknown as SupplierRow[]
  },

  create(data: {
    supplier_code: string
    supplier_name: string
    supplier_type?: string
    contact_person?: string
    phone?: string
    address?: string
    payment_terms?: string
    notes?: string
  }): SupplierRow {
    const id = randomUUID()
    getDb().prepare(`INSERT INTO suppliers (id, supplier_code, supplier_name, supplier_type, contact_person,
      phone, address, payment_terms, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.supplier_code, data.supplier_name, data.supplier_type || null,
        data.contact_person || null, data.phone || null, data.address || null,
        data.payment_terms || null, data.notes || null])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<SupplierRow, 'id' | 'created_at'>>): SupplierRow {
    const sets: string[] = []; const params: unknown[] = []
    const fields = ['supplier_code', 'supplier_name', 'supplier_type', 'contact_person', 'phone',
      'address', 'payment_terms', 'notes', 'is_active']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) { sets.push(`${f} = ?`); params.push((data as Record<string, unknown>)[f]) }
    }
    if (sets.length) { sets.push("updated_at = datetime('now','localtime')"); params.push(id)
      getDb().prepare(`UPDATE suppliers SET ${sets.join(', ')} WHERE id = ?`).run(params); saveDatabase() }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM suppliers WHERE id = ?').run([id])
    saveDatabase()
  }
}
