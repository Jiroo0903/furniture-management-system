import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface CategoryRow {
  id: string
  name: string
  description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export const categoryRepo = {
  findAll(): CategoryRow[] {
    return getDb()
      .prepare('SELECT * FROM product_categories ORDER BY sort_order ASC, created_at ASC')
      .all([]) as unknown as CategoryRow[]
  },

  findById(id: string): CategoryRow | undefined {
    return getDb()
      .prepare('SELECT * FROM product_categories WHERE id = ?')
      .get([id]) as CategoryRow | undefined
  },

  create(data: { name: string; description?: string; sort_order?: number }): CategoryRow {
    const id = randomUUID()
    getDb()
      .prepare(
        'INSERT INTO product_categories (id, name, description, sort_order) VALUES (?, ?, ?, ?)'
      )
      .run([id, data.name, data.description || null, data.sort_order || 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: { name?: string; description?: string; sort_order?: number }): CategoryRow {
    const sets: string[] = []
    const params: unknown[] = []

    if (data.name !== undefined) {
      sets.push('name = ?')
      params.push(data.name)
    }
    if (data.description !== undefined) {
      sets.push('description = ?')
      params.push(data.description)
    }
    if (data.sort_order !== undefined) {
      sets.push('sort_order = ?')
      params.push(data.sort_order)
    }

    if (sets.length > 0) {
      sets.push("updated_at = datetime('now','localtime')")
      params.push(id)
      getDb()
        .prepare(`UPDATE product_categories SET ${sets.join(', ')} WHERE id = ?`)
        .run(params)
      saveDatabase()
    }

    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM product_categories WHERE id = ?').run([id])
    saveDatabase()
  }
}
