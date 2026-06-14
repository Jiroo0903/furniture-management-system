import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface DocumentRow {
  id: string
  product_id: string
  document_type_id: string
  file_name: string
  file_path: string
  file_size: number
  file_md5: string | null
  version: number
  description: string | null
  uploaded_at: string
  updated_at: string
}

export interface DocumentVersionRow {
  id: string
  document_id: string
  version: number
  file_name: string
  file_path: string
  file_size: number
  file_md5: string | null
  change_note: string | null
  created_at: string
}

export interface DocTypeRow {
  id: string
  parent_id: string | null
  name: string
  sort_order: number
  is_required: number
  created_at: string
}

export interface DocTypeTreeNode {
  id: string
  parent_id: string | null
  name: string
  sort_order: number
  is_required: boolean
  children: DocTypeTreeNode[]
}

export const documentRepo = {
  findByProduct(productId: string, docTypeId?: string): DocumentRow[] {
    let sql = 'SELECT * FROM documents WHERE product_id = ?'
    const params: unknown[] = [productId]

    if (docTypeId) {
      sql += ' AND document_type_id = ?'
      params.push(docTypeId)
    }

    sql += ' ORDER BY uploaded_at DESC'
    return getDb().prepare(sql).all(params) as unknown as DocumentRow[]
  },

  findById(id: string): DocumentRow | undefined {
    return getDb()
      .prepare('SELECT * FROM documents WHERE id = ?')
      .get([id]) as DocumentRow | undefined
  },

  findByProductAndType(productId: string, docTypeId: string): DocumentRow | undefined {
    return getDb()
      .prepare(
        'SELECT * FROM documents WHERE product_id = ? AND document_type_id = ? ORDER BY version DESC LIMIT 1'
      )
      .get([productId, docTypeId]) as DocumentRow | undefined
  },

  create(data: {
    product_id: string
    document_type_id: string
    file_name: string
    file_path: string
    file_size: number
    file_md5?: string
    description?: string
  }): DocumentRow {
    const id = randomUUID()
    const existing = this.findByProductAndType(data.product_id, data.document_type_id)
    const version = existing ? existing.version + 1 : 1

    if (existing) {
      // Archive old version
      getDb()
        .prepare(
          `INSERT INTO document_versions (id, document_id, version, file_name, file_path, file_size, file_md5)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run([
          randomUUID(),
          existing.id,
          existing.version,
          existing.file_name,
          existing.file_path,
          existing.file_size,
          existing.file_md5 || null
        ])

      // Update existing document
      getDb()
        .prepare(
          `UPDATE documents SET file_name = ?, file_path = ?, file_size = ?, file_md5 = ?, version = ?, description = ?, updated_at = datetime('now','localtime') WHERE id = ?`
        )
        .run([
          data.file_name,
          data.file_path,
          data.file_size,
          data.file_md5 || null,
          version,
          data.description || null,
          existing.id
        ])
      saveDatabase()
      return this.findById(existing.id)!
    }

    // Create new document
    getDb()
      .prepare(
        `INSERT INTO documents (id, product_id, document_type_id, file_name, file_path, file_size, file_md5, version, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run([
        id,
        data.product_id,
        data.document_type_id,
        data.file_name,
        data.file_path,
        data.file_size,
        data.file_md5 || null,
        version,
        data.description || null
      ])
    saveDatabase()
    return this.findById(id)!
  },

  delete(id: string): { file_path: string; version_file_paths: string[] } {
    const doc = this.findById(id)
    if (!doc) {
      return { file_path: '', version_file_paths: [] }
    }

    const versions = this.getVersions(id)
    const versionPaths = versions.map((v) => v.file_path)

    getDb().prepare('DELETE FROM documents WHERE id = ?').run([id])
    saveDatabase()
    return { file_path: doc.file_path, version_file_paths: versionPaths }
  },

  getVersions(documentId: string): DocumentVersionRow[] {
    return getDb()
      .prepare('SELECT * FROM document_versions WHERE document_id = ? ORDER BY version DESC')
      .all([documentId]) as unknown as DocumentVersionRow[]
  },

  getDocTypes(): DocTypeRow[] {
    return getDb()
      .prepare('SELECT * FROM document_types ORDER BY sort_order ASC')
      .all([]) as unknown as DocTypeRow[]
  },

  getDocTypeTree(): DocTypeTreeNode[] {
    const all = this.getDocTypes()
    const map = new Map<string, DocTypeTreeNode>()
    const roots: DocTypeTreeNode[] = []

    for (const row of all) {
      map.set(row.id, {
        id: row.id,
        parent_id: row.parent_id,
        name: row.name,
        sort_order: row.sort_order,
        is_required: row.is_required === 1,
        children: []
      })
    }

    for (const node of map.values()) {
      if (node.parent_id && map.has(node.parent_id)) {
        map.get(node.parent_id)!.children.push(node)
      } else if (!node.parent_id) {
        roots.push(node)
      }
    }

    return roots
  },

  getStats(): { totalDocuments: number; recentUpdates: number } {
    const total = (
      getDb().prepare('SELECT COUNT(*) as count FROM documents').get([]) as { count: number }
    ).count
    const recent = (
      getDb()
        .prepare(
          "SELECT COUNT(*) as count FROM documents WHERE updated_at >= datetime('now', '-7 days', 'localtime')"
        )
        .get([]) as { count: number }
    ).count
    return { totalDocuments: total, recentUpdates: recent }
  }
}
