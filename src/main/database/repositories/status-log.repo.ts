import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface StatusLogRow {
  id: string
  product_id: string
  from_status: string | null
  to_status: string
  notes: string | null
  changed_at: string
}

export const statusLogRepo = {
  findByProduct(productId: string): StatusLogRow[] {
    return getDb()
      .prepare('SELECT * FROM product_status_log WHERE product_id = ? ORDER BY changed_at ASC')
      .all([productId]) as StatusLogRow[]
  },

  create(data: {
    product_id: string
    from_status: string | null
    to_status: string
    notes?: string
  }): StatusLogRow {
    const id = randomUUID()
    getDb()
      .prepare(
        'INSERT INTO product_status_log (id, product_id, from_status, to_status, notes) VALUES (?, ?, ?, ?, ?)'
      )
      .run([id, data.product_id, data.from_status, data.to_status, data.notes || null])
    saveDatabase()
    return getDb().prepare('SELECT * FROM product_status_log WHERE id = ?').get([id]) as StatusLogRow
  }
}
