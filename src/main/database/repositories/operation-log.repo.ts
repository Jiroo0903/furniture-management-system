import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

export interface OperationLogRow {
  id: string
  user_id: string | null
  username: string | null
  action: string
  entity_type: string
  entity_id: string | null
  details: string | null
  created_at: string
}

export const operationLogRepo = {
  create(data: {
    user_id?: string
    username?: string
    action: string
    entity_type: string
    entity_id?: string
    details?: string
  }): void {
    getDb()
      .prepare(
        'INSERT INTO operation_logs (id, user_id, username, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run([
        randomUUID(),
        data.user_id || null,
        data.username || null,
        data.action,
        data.entity_type,
        data.entity_id || null,
        data.details || null
      ])
    saveDatabase()
  },

  findAll(limit = 100): OperationLogRow[] {
    return getDb()
      .prepare('SELECT * FROM operation_logs ORDER BY created_at DESC LIMIT ?')
      .all([limit]) as OperationLogRow[]
  },

  findByEntity(entityType: string, entityId: string): OperationLogRow[] {
    return getDb()
      .prepare('SELECT * FROM operation_logs WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC')
      .all([entityType, entityId]) as OperationLogRow[]
  }
}
