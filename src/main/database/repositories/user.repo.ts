import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'
import { settingsRepo } from './settings.repo'

export interface UserRow {
  id: string
  username: string
  display_name: string
  role: 'admin' | 'designer' | 'production_supervisor' | 'warehouse_admin'
  is_active: number
  created_at: string
}

export const userRepo = {
  findAll(): UserRow[] {
    return getDb().prepare('SELECT * FROM users ORDER BY created_at ASC').all([]) as UserRow[]
  },

  findById(id: string): UserRow | undefined {
    return getDb().prepare('SELECT * FROM users WHERE id = ?').get([id]) as UserRow | undefined
  },

  getCurrent(): UserRow | null {
    const userId = settingsRepo.get('current_user_id')
    if (!userId) return null
    return this.findById(userId) || null
  },

  setCurrent(userId: string): void {
    settingsRepo.set('current_user_id', userId)
  },

  create(data: { username: string; display_name: string; role: string }): UserRow {
    const id = randomUUID()
    getDb()
      .prepare('INSERT INTO users (id, username, display_name, role) VALUES (?, ?, ?, ?)')
      .run([id, data.username, data.display_name, data.role])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: { display_name?: string; role?: string; is_active?: number }): UserRow {
    const sets: string[] = []; const params: unknown[] = []
    if (data.display_name !== undefined) { sets.push('display_name = ?'); params.push(data.display_name) }
    if (data.role !== undefined) { sets.push('role = ?'); params.push(data.role) }
    if (data.is_active !== undefined) { sets.push('is_active = ?'); params.push(data.is_active) }
    if (sets.length > 0) {
      params.push(id)
      getDb().prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM users WHERE id = ?').run([id])
    saveDatabase()
  }
}
