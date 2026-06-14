import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface TagRow {
  id: string
  tag_type: 'material' | 'space' | 'style'
  name: string
  sort_order: number
  created_at: string
}

export const tagRepo = {
  findAll(tagType?: string): TagRow[] {
    if (tagType) {
      return getDb()
        .prepare('SELECT * FROM product_tags WHERE tag_type = ? ORDER BY sort_order ASC')
        .all([tagType]) as TagRow[]
    }
    return getDb()
      .prepare('SELECT * FROM product_tags ORDER BY tag_type, sort_order ASC')
      .all([]) as TagRow[]
  },

  findById(id: string): TagRow | undefined {
    return getDb().prepare('SELECT * FROM product_tags WHERE id = ?').get([id]) as TagRow | undefined
  },

  create(data: { tag_type: string; name: string; sort_order?: number }): TagRow {
    const id = randomUUID()
    getDb()
      .prepare('INSERT INTO product_tags (id, tag_type, name, sort_order) VALUES (?, ?, ?, ?)')
      .run([id, data.tag_type, data.name, data.sort_order ?? 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: { name?: string; sort_order?: number }): TagRow {
    const sets: string[] = []
    const params: unknown[] = []
    if (data.name !== undefined) { sets.push('name = ?'); params.push(data.name) }
    if (data.sort_order !== undefined) { sets.push('sort_order = ?'); params.push(data.sort_order) }
    if (sets.length > 0) {
      params.push(id)
      getDb().prepare(`UPDATE product_tags SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM product_tags WHERE id = ?').run([id])
    saveDatabase()
  },

  getTagsForProduct(productId: string): TagRow[] {
    return getDb()
      .prepare(
        `SELECT t.* FROM product_tags t
         INNER JOIN product_tag_mapping m ON t.id = m.tag_id
         WHERE m.product_id = ?
         ORDER BY t.tag_type, t.sort_order`
      )
      .all([productId]) as TagRow[]
  },

  getProductsByTag(tagId: string): Array<Record<string, unknown>> {
    return getDb()
      .prepare(
        `SELECT p.* FROM products p
         INNER JOIN product_tag_mapping m ON p.id = m.product_id
         WHERE m.tag_id = ?
         ORDER BY p.product_code ASC`
      )
      .all([tagId]) as Array<Record<string, unknown>>
  },

  setTagsForProduct(productId: string, tagIds: string[]): void {
    const db = getDb()
    db.exec('BEGIN TRANSACTION')
    db.prepare('DELETE FROM product_tag_mapping WHERE product_id = ?').run([productId])
    const insert = db.prepare('INSERT INTO product_tag_mapping (product_id, tag_id) VALUES (?, ?)')
    for (const tagId of tagIds) {
      insert.run([productId, tagId])
    }
    db.exec('COMMIT')
    saveDatabase()
  }
}
