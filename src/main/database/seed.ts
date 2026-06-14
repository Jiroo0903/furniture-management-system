import { getDb, saveDatabase } from './connection'
import { randomUUID } from 'crypto'
import { settingsRepo } from './repositories/settings.repo'

export function seedDocumentTypes(): void {
  const db = getDb()

  const existing = db.prepare('SELECT COUNT(*) as count FROM document_types').get([]) as { count: number }
  if (existing && existing.count > 0) {
    return
  }

  const insert = db.prepare(
    'INSERT INTO document_types (id, parent_id, name, sort_order, is_required) VALUES (?, ?, ?, ?, ?)'
  )

  const runInserts = () => {
    // 1. 外观设计方案
    const t1 = randomUUID()
    insert.run([t1, null, '外观设计方案', 1, 1])

    // 2. 产品结构图纸
    const t2 = randomUUID()
    insert.run([t2, null, '产品结构图纸', 2, 1])

    // 3. 产品报价
    const t3 = randomUUID()
    insert.run([t3, null, '产品报价', 3, 1])

    // 4. 样柜评审表
    const t4 = randomUUID()
    insert.run([t4, null, '样柜评审表', 4, 1])

    // 5. 样柜品质检验报告
    const t5 = randomUUID()
    insert.run([t5, null, '样柜品质检验报告', 5, 1])

    // 6. 产品信息（香港实惠提供）
    const t6 = randomUUID()
    insert.run([t6, null, '产品信息（香港实惠提供）', 6, 1])

    // 7. 安装说明书
    const t7 = randomUUID()
    insert.run([t7, null, '安装说明书', 7, 1])

    // 8. 包装方案 (parent with sub-items)
    const t8 = randomUUID()
    insert.run([t8, null, '包装方案', 8, 0])
    insert.run([randomUUID(), t8, '分包方案', 1, 1])
    insert.run([randomUUID(), t8, '包材清单（泡沫、护角、纸箱）', 2, 1])
    insert.run([randomUUID(), t8, '箱唛资料', 3, 1])
    insert.run([randomUUID(), t8, '纸箱排版方案', 4, 1])

    // 9. 部件图
    const t9 = randomUUID()
    insert.run([t9, null, '部件图', 9, 1])

    // 10. 生产数据 (parent with sub-items)
    const t10 = randomUUID()
    insert.run([t10, null, '生产数据', 10, 0])
    insert.run([randomUUID(), t10, 'BOM表', 1, 1])
    insert.run([randomUUID(), t10, '加工数据', 2, 1])
    insert.run([randomUUID(), t10, '筑木模型', 3, 1])

    // 11. 产品开发日志
    const t11 = randomUUID()
    insert.run([t11, null, '产品开发日志', 11, 0])
  }

  db.exec('BEGIN TRANSACTION')
  runInserts()
  db.exec('COMMIT')
  saveDatabase()
  console.log('Document types seeded successfully')
}

export function seedProductTags(): void {
  const db = getDb()

  const existing = db.prepare('SELECT COUNT(*) as count FROM product_tags').get([]) as { count: number }
  if (existing && existing.count > 0) {
    return
  }

  const insert = db.prepare('INSERT INTO product_tags (id, tag_type, name, sort_order) VALUES (?, ?, ?, ?)')

  const tags: Array<[string, string, number]> = [
    ['material', '实木', 1], ['material', '板材', 2], ['material', '金属', 3],
    ['material', '玻璃', 4], ['material', '石材', 5], ['material', '混搭', 6],
    ['space', '卧室', 1], ['space', '客厅', 2], ['space', '餐厅', 3],
    ['space', '书房', 4], ['space', '玄关', 5], ['space', '阳台', 6],
    ['style', '奶油风', 1], ['style', '原木风', 2], ['style', '现代简约', 3],
    ['style', '轻奢', 4], ['style', '北欧', 5], ['style', '新中式', 6],
  ]

  db.exec('BEGIN TRANSACTION')
  for (const [type, name, sort] of tags) {
    insert.run([randomUUID(), type, name, sort])
  }
  db.exec('COMMIT')
  saveDatabase()
  console.log('Product tags seeded successfully')
}

export function seedDefaultCategories(): void {
  const db = getDb()

  const existing = db.prepare('SELECT COUNT(*) as count FROM product_categories').get([]) as { count: number }
  if (existing && existing.count > 0) {
    return
  }

  const insert = db.prepare('INSERT INTO product_categories (id, name, description, sort_order) VALUES (?, ?, ?, ?)')
  insert.run([randomUUID(), '奶油风', '奶油风系列产品', 0])
  insert.run([randomUUID(), '原木风', '原木风系列产品', 1])
  saveDatabase()
  console.log('Default categories seeded successfully')
}

export function seedDefaultUsers(): void {
  const db = getDb()

  const existing = db.prepare('SELECT COUNT(*) as count FROM users').get([]) as { count: number }
  if (existing && existing.count > 0) {
    return
  }

  const insert = db.prepare('INSERT INTO users (id, username, display_name, role) VALUES (?, ?, ?, ?)')

  const users: Array<[string, string, string, string]> = [
    ['admin', '管理员', 'admin'],
    ['designer', '设计师', 'designer'],
    ['production', '生产主管', 'production_supervisor'],
    ['warehouse', '仓库管理员', 'warehouse_admin'],
  ]

  let adminId = ''
  db.exec('BEGIN TRANSACTION')
  for (const [username, displayName, role] of users) {
    const id = randomUUID()
    if (username === 'admin') adminId = id
    insert.run([id, username, displayName, role])
  }
  db.exec('COMMIT')

  if (adminId) {
    settingsRepo.set('current_user_id', adminId)
  }
  saveDatabase()
  console.log('Default users seeded successfully')
}
