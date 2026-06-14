import initSqlJs, { Database as SqlJsDatabase, Statement, SqlValue, BindParams } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'

// Wrapper around sql.js Statement to provide better-sqlite3-like API
class StatementWrapper {
  private stmt: Statement
  private columnNames: string[]

  constructor(stmt: Statement) {
    this.stmt = stmt
    this.columnNames = stmt.getColumnNames()
  }

  // Get first row as a plain object
  get(params?: BindParams): Record<string, SqlValue> | undefined {
    if (params) {
      this.stmt.bind(params)
    }
    if (this.stmt.step()) {
      const row = this.stmt.getAsObject()
      this.stmt.reset()
      return row as Record<string, SqlValue>
    }
    this.stmt.reset()
    return undefined
  }

  // Get all rows as plain objects
  all(params?: BindParams): Record<string, SqlValue>[] {
    if (params) {
      this.stmt.bind(params)
    }
    const results: Record<string, SqlValue>[] = []
    while (this.stmt.step()) {
      const values = this.stmt.get()
      const row: Record<string, SqlValue> = {}
      this.columnNames.forEach((col, idx) => {
        row[col] = values[idx]
      })
      results.push(row)
    }
    this.stmt.reset()
    return results
  }

  // Execute a statement, no return
  run(params?: BindParams): void {
    if (params) {
      this.stmt.bind(params)
    }
    this.stmt.step()
    this.stmt.reset()
  }

  free(): void {
    this.stmt.free()
  }
}

// Wrapped database with better-sqlite3-like prepare()
class WrappedDatabase {
  private rawDb: SqlJsDatabase

  constructor(rawDb: SqlJsDatabase) {
    this.rawDb = rawDb
  }

  prepare(sql: string): StatementWrapper {
    return new StatementWrapper(this.rawDb.prepare(sql))
  }

  exec(sql: string): void {
    this.rawDb.exec(sql)
  }

  run(sql: string, params?: BindParams): void {
    this.rawDb.run(sql, params)
  }

  export(): Uint8Array {
    return this.rawDb.export()
  }

  close(): void {
    this.rawDb.close()
  }

  getRaw(): SqlJsDatabase {
    return this.rawDb
  }
}

let db: WrappedDatabase | null = null
let dbPath = ''

export function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  const dbDir = join(userDataPath, 'data')
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true })
  }
  return join(dbDir, 'product_docs.db')
}

export async function initDatabase(): Promise<void> {
  dbPath = getDbPath()
  const SQL = await initSqlJs()

  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath)
    const rawDb = new SQL.Database(buffer)
    db = new WrappedDatabase(rawDb)
    console.log(`Database loaded from: ${dbPath}`)
  } else {
    const rawDb = new SQL.Database()
    db = new WrappedDatabase(rawDb)
    console.log(`New database created`)
  }

  db.run('PRAGMA foreign_keys = ON')
}

export function getDb(): WrappedDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function saveDatabase(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  const parentDir = join(dbPath, '..')
  if (!existsSync(parentDir)) {
    mkdirSync(parentDir, { recursive: true })
  }
  writeFileSync(dbPath, buffer)
}

export function closeDatabase(): void {
  if (db) {
    saveDatabase()
    db.close()
    db = null
  }
}
