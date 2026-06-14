import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface SeriesRow {
  id: string
  category_id: string
  name: string
  description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export const seriesRepo = {
  findAll(categoryId?: string): SeriesRow[] {
    if (categoryId) {
      return getDb()
        .prepare('SELECT * FROM product_series WHERE category_id = ? ORDER BY sort_order ASC, created_at ASC')
        .all([categoryId]) as SeriesRow[]
    }
    return getDb()
      .prepare('SELECT * FROM product_series ORDER BY sort_order ASC, created_at ASC')
      .all([]) as SeriesRow[]
  },

  findById(id: string): SeriesRow | undefined {
    return getDb().prepare('SELECT * FROM product_series WHERE id = ?').get([id]) as SeriesRow | undefined
  },

  create(data: { category_id: string; name: string; description?: string; sort_order?: number }): SeriesRow {
    const id = randomUUID()
    getDb()
      .prepare('INSERT INTO product_series (id, category_id, name, description, sort_order) VALUES (?, ?, ?, ?, ?)')
      .run([id, data.category_id, data.name, data.description || null, data.sort_order ?? 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: { name?: string; description?: string; sort_order?: number; category_id?: string }): SeriesRow {
    const sets: string[] = []; const params: unknown[] = []
    if (data.name !== undefined) { sets.push('name = ?'); params.push(data.name) }
    if (data.description !== undefined) { sets.push('description = ?'); params.push(data.description) }
    if (data.sort_order !== undefined) { sets.push('sort_order = ?'); params.push(data.sort_order) }
    if (data.category_id !== undefined) { sets.push('category_id = ?'); params.push(data.category_id) }
    if (sets.length > 0) {
      sets.push("updated_at = datetime('now','localtime')")
      params.push(id)
      getDb().prepare(`UPDATE product_series SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM product_series WHERE id = ?').run([id])
    saveDatabase()
  },

  getProducts(seriesId: string): Array<Record<string, unknown>> {
    return getDb()
      .prepare('SELECT * FROM products WHERE series_id = ? ORDER BY product_code ASC')
      .all([seriesId]) as Array<Record<string, unknown>>
  }
}
