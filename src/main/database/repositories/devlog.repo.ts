import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface DevLogRow {
  id: string
  product_id: string
  log_date: string
  title: string
  content: string
  log_type: 'general' | 'milestone' | 'issue' | 'decision'
  attachments: string | null
  created_at: string
  updated_at: string
}

export const devLogRepo = {
  findByProduct(productId: string, filters?: { log_type?: string; date_from?: string; date_to?: string }): DevLogRow[] {
    let sql = 'SELECT * FROM development_logs WHERE product_id = ?'
    const params: unknown[] = [productId]

    if (filters?.log_type) {
      sql += ' AND log_type = ?'
      params.push(filters.log_type)
    }
    if (filters?.date_from) {
      sql += ' AND log_date >= ?'
      params.push(filters.date_from)
    }
    if (filters?.date_to) {
      sql += ' AND log_date <= ?'
      params.push(filters.date_to)
    }

    sql += ' ORDER BY log_date DESC, created_at DESC'
    return getDb().prepare(sql).all(params) as unknown as DevLogRow[]
  },

  findById(id: string): DevLogRow | undefined {
    return getDb()
      .prepare('SELECT * FROM development_logs WHERE id = ?')
      .get([id]) as DevLogRow | undefined
  },

  create(data: {
    product_id: string
    log_date: string
    title: string
    content?: string
    log_type?: string
    attachments?: string
  }): DevLogRow {
    const id = randomUUID()
    getDb()
      .prepare(
        `INSERT INTO development_logs (id, product_id, log_date, title, content, log_type, attachments)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run([
        id,
        data.product_id,
        data.log_date,
        data.title,
        data.content || '',
        data.log_type || 'general',
        data.attachments || null
      ])
    saveDatabase()
    return this.findById(id)!
  },

  update(
    id: string,
    data: {
      log_date?: string
      title?: string
      content?: string
      log_type?: string
      attachments?: string
    }
  ): DevLogRow {
    const sets: string[] = []
    const params: unknown[] = []

    const fields: (keyof typeof data)[] = ['log_date', 'title', 'content', 'log_type', 'attachments']
    for (const field of fields) {
      if (data[field] !== undefined) {
        sets.push(`${field} = ?`)
        params.push(data[field])
      }
    }

    if (sets.length > 0) {
      sets.push("updated_at = datetime('now','localtime')")
      params.push(id)
      getDb()
        .prepare(`UPDATE development_logs SET ${sets.join(', ')} WHERE id = ?`)
        .run(params)
      saveDatabase()
    }

    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM development_logs WHERE id = ?').run([id])
    saveDatabase()
  }
}
