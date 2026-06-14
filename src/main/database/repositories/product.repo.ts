import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'
import { statusTransitionService } from '../../services/status-transition.service'
import { statusLogRepo } from './status-log.repo'

export interface ProductRow {
  id: string
  category_id: string
  series_id: string | null
  product_code: string
  product_name: string
  model: string | null
  specification: string | null
  color: string | null
  status: 'draft' | 'design' | 'prototype' | 'review' | 'trial' | 'production' | 'discontinued'
  notes: string | null
  image_path: string | null
  status_entered_at: string
  created_at: string
  updated_at: string
}

export const productRepo = {
  findAll(filters?: { category_id?: string; status?: string; series_id?: string }): ProductRow[] {
    let sql = 'SELECT * FROM products WHERE 1=1'
    const params: unknown[] = []

    if (filters?.category_id) {
      sql += ' AND category_id = ?'
      params.push(filters.category_id)
    }
    if (filters?.status) {
      sql += ' AND status = ?'
      params.push(filters.status)
    }
    if (filters?.series_id) {
      sql += ' AND series_id = ?'
      params.push(filters.series_id)
    }

    sql += ' ORDER BY product_code ASC'
    return getDb().prepare(sql).all(params) as unknown as ProductRow[]
  },

  findById(id: string): ProductRow | undefined {
    return getDb()
      .prepare('SELECT * FROM products WHERE id = ?')
      .get([id]) as ProductRow | undefined
  },

  findByCode(code: string): ProductRow | undefined {
    return getDb()
      .prepare('SELECT * FROM products WHERE product_code = ?')
      .get([code]) as ProductRow | undefined
  },

  search(query: string): ProductRow[] {
    const like = `%${query}%`
    return getDb()
      .prepare(
        'SELECT * FROM products WHERE product_name LIKE ? OR product_code LIKE ? OR model LIKE ? ORDER BY product_code ASC'
      )
      .all([like, like, like]) as unknown as ProductRow[]
  },

  create(data: {
    category_id: string
    series_id?: string
    product_code: string
    product_name: string
    model?: string
    specification?: string
    color?: string
    status?: string
    notes?: string
    image_path?: string
  }): ProductRow {
    const id = randomUUID()
    getDb()
      .prepare(
        `INSERT INTO products (id, category_id, series_id, product_code, product_name, model, specification, color, status, notes, image_path)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run([
        id,
        data.category_id,
        data.series_id || null,
        data.product_code,
        data.product_name,
        data.model || null,
        data.specification || null,
        data.color || null,
        data.status || 'draft',
        data.notes || null,
        data.image_path || null
      ])
    saveDatabase()
    return this.findById(id)!
  },

  update(
    id: string,
    data: {
      category_id?: string
      series_id?: string
      product_code?: string
      product_name?: string
      model?: string
      specification?: string
      color?: string
      status?: string
      notes?: string
      image_path?: string
    }
  ): ProductRow {
    const sets: string[] = []
    const params: unknown[] = []

    const fields: (keyof typeof data)[] = [
      'category_id',
      'series_id',
      'product_code',
      'product_name',
      'model',
      'specification',
      'color',
      'status',
      'notes',
      'image_path'
    ]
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
        .prepare(`UPDATE products SET ${sets.join(', ')} WHERE id = ?`)
        .run(params)
      saveDatabase()
    }

    return this.findById(id)!
  },

  changeStatus(id: string, newStatus: string, notes?: string): ProductRow {
    const product = this.findById(id)
    if (!product) throw new Error('产品不存在')

    if (!statusTransitionService.canTransition(product.status, newStatus)) {
      throw new Error(`不允许从「${statusTransitionService.getStatusLabel(product.status)}」变更为「${statusTransitionService.getStatusLabel(newStatus)}」`)
    }

    statusLogRepo.create({
      product_id: id,
      from_status: product.status,
      to_status: newStatus,
      notes
    })

    getDb()
      .prepare("UPDATE products SET status = ?, status_entered_at = datetime('now','localtime'), updated_at = datetime('now','localtime') WHERE id = ?")
      .run([newStatus, id])
    saveDatabase()
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM products WHERE id = ?').run([id])
    saveDatabase()
  }
}
