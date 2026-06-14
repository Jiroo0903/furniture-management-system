import { ipcMain, dialog, BrowserWindow, shell } from 'electron'
import { readdirSync, statSync, existsSync, readFileSync } from 'fs'
import { join, extname } from 'path'
import { categoryRepo } from '../database/repositories/category.repo'
import { productRepo } from '../database/repositories/product.repo'
import { documentRepo } from '../database/repositories/document.repo'
import { devLogRepo } from '../database/repositories/devlog.repo'
import { settingsRepo } from '../database/repositories/settings.repo'
import { tagRepo } from '../database/repositories/tag.repo'
import { seriesRepo } from '../database/repositories/series.repo'
import { statusLogRepo } from '../database/repositories/status-log.repo'
import { statusTransitionService } from '../services/status-transition.service'
import { userRepo } from '../database/repositories/user.repo'
import { operationLogRepo } from '../database/repositories/operation-log.repo'
import { permissionService } from '../services/permission.service'
import { documentService } from '../services/document.service'
import { searchService } from '../services/search.service'
import { statsService } from '../services/stats.service'
import { fileStorageService, FileInfo } from '../services/fileStorage.service'
import { importService } from '../services/import.service'
import { bomPanelRepo, bomHardwareRepo, productColorRepo, packagingPlanRepo } from '../database/repositories/bom.repo'
import { warehouseRepo, locationRepo, inventoryFinishedRepo, inventoryPanelRepo, inventoryHardwareRepo, stockTransactionRepo } from '../database/repositories/inventory.repo'
import { customerRepo, supplierRepo } from '../database/repositories/partner.repo'
import { mrpService } from '../services/mrp.service'
import { inventoryService } from '../services/inventory.service'
import { salesOrderRepo, deliveryRepo } from '../database/repositories/sales.repo'
import { purchaseOrderRepo, supplierPriceRepo } from '../database/repositories/purchase.repo'
import { receivableRepo, payableRepo, paymentRepo, expenseRepo } from '../database/repositories/finance.repo'

function getCategoryName(categoryId: string): string {
  const cat = categoryRepo.findById(categoryId)
  return cat ? cat.name : '未分类'
}

function getDocTypeInfo(docTypeId: string): { sort_order: number; name: string } {
  const all = documentRepo.getDocTypes()
  const dt = all.find((d) => d.id === docTypeId)
  return dt ? { sort_order: dt.sort_order, name: dt.name } : { sort_order: 0, name: '未知类型' }
}

function logOperation(action: string, entityType: string, entityId?: string, details?: string): void {
  try {
    operationLogRepo.create({
      user_id: permissionService.getCurrentUserId(),
      username: permissionService.getCurrentUsername(),
      action,
      entity_type: entityType,
      entity_id: entityId,
      details
    })
  } catch { /* silent fail for logging */ }
}

export function registerAllIpcHandlers(): void {
  // ==================== Product ====================
  ipcMain.handle('product:list', (_event, filters?: { category_id?: string; status?: string }) => {
    return productRepo.findAll(filters)
  })

  ipcMain.handle('product:getById', (_event, id: string) => {
    return productRepo.findById(id) || null
  })

  ipcMain.handle('product:create', (_event, data) => {
    try {
      // Handle product image: only copy if absolute path (new upload)
      if (data.image_path && data.image_path.trim()) {
        const isAbsolute = data.image_path.match(/^[A-Za-z]:[\\/]/) || data.image_path.startsWith('/')
        if (isAbsolute) {
          const catName = getCategoryName(data.category_id)
          const newImagePath = fileStorageService.storeProductImage(
            data.image_path, catName, data.product_code, data.product_name
          )
          data.image_path = newImagePath
        }
      }

      const product = productRepo.create(data)
      logOperation('create', 'product', product.id)
      // Ensure folder structure
      const catName = getCategoryName(product.category_id)
      const typeTree = documentRepo.getDocTypeTree()

      fileStorageService.ensureProductFolders(
        catName,
        product.product_code,
        product.product_name,
        typeTree.map((t) => ({
          sort_order: t.sort_order,
          name: t.name,
          children: t.children
        }))
      )

      return product
    } catch (error) {
      if ((error as Error).message?.includes('UNIQUE constraint')) {
        throw new Error('产品编码已存在，请使用其他编码')
      }
      throw error
    }
  })

  ipcMain.handle('product:update', (_event, id: string, data) => {
    // Handle product image: only copy if it's a new absolute path (not an existing relative path)
    if (data.image_path && data.image_path.trim()) {
      const isAbsolute = data.image_path.match(/^[A-Za-z]:[\\/]/) || data.image_path.startsWith('/')
      if (isAbsolute) {
        const product = productRepo.findById(id)
        if (product) {
          const catName = getCategoryName(product.category_id)
          const newImagePath = fileStorageService.storeProductImage(
            data.image_path, catName, product.product_code, product.product_name
          )
          data.image_path = newImagePath
        }
      }
    }

    const updated = productRepo.update(id, data)
    logOperation('update', 'product', id)
    return updated
  })

  ipcMain.handle('product:delete', (_event, id: string) => {
    productRepo.delete(id)
    logOperation('delete', 'product', id)
  })

  ipcMain.handle('product:search', (_event, query: string) => {
    return searchService.search(query)
  })

  // ==================== Category ====================
  ipcMain.handle('category:list', () => {
    return categoryRepo.findAll()
  })

  ipcMain.handle('category:getById', (_event, id: string) => {
    return categoryRepo.findById(id) || null
  })

  ipcMain.handle('category:create', (_event, data) => {
    return categoryRepo.create(data)
  })

  ipcMain.handle('category:update', (_event, id: string, data) => {
    return categoryRepo.update(id, data)
  })

  ipcMain.handle('category:delete', (_event, id: string) => {
    categoryRepo.delete(id)
  })

  // ==================== Document Types ====================
  ipcMain.handle('doctype:tree', () => {
    return documentRepo.getDocTypeTree()
  })

  // ==================== Document ====================
  ipcMain.handle('document:listByProduct', (_event, productId: string, docTypeId?: string) => {
    return documentRepo.findByProduct(productId, docTypeId)
  })

  ipcMain.handle('document:getById', (_event, id: string) => {
    return documentRepo.findById(id) || null
  })

  ipcMain.handle(
    'document:upload',
    async (_event, productId: string, docTypeId: string, filePath: string, note?: string) => {
      const product = productRepo.findById(productId)
      if (!product) throw new Error('产品不存在')

      const catName = getCategoryName(product.category_id)
      const docType = getDocTypeInfo(docTypeId)

      return documentService.uploadDocument(
        filePath,
        productId,
        docTypeId,
        catName,
        product.product_code,
        product.product_name,
        docType.sort_order,
        docType.name,
        note
      )
    }
  )

  ipcMain.handle('document:delete', (_event, id: string) => {
    documentService.deleteDocument(id)
  })

  ipcMain.handle('document:getVersions', (_event, documentId: string) => {
    return documentRepo.getVersions(documentId)
  })

  ipcMain.handle('document:download', async (_event, id: string) => {
    const doc = documentRepo.findById(id)
    if (!doc) throw new Error('文档不存在')

    const win = BrowserWindow.getFocusedWindow()
    if (!win) throw new Error('No active window')

    const result = await dialog.showSaveDialog(win, {
      title: '保存文件',
      defaultPath: doc.file_name,
      filters: [{ name: '所有文件', extensions: ['*'] }]
    })

    if (!result.canceled && result.filePath) {
      documentService.downloadDocument(id, result.filePath)
    }
  })

  ipcMain.handle('document:computeMissing', (_event, productId: string) => {
    return documentService.computeMissingDocs(productId)
  })

  ipcMain.handle('document:openFile', (_event, filePath: string) => {
    documentService.openFile(filePath)
  })

  ipcMain.handle('document:openFolder', (_event, folderPath: string) => {
    documentService.openFolder(folderPath)
  })

  // ==================== DevLog ====================
  ipcMain.handle(
    'devlog:listByProduct',
    (_event, productId: string, filters?: { log_type?: string; date_from?: string; date_to?: string }) => {
      return devLogRepo.findByProduct(productId, filters)
    }
  )

  ipcMain.handle('devlog:create', (_event, data) => {
    return devLogRepo.create(data)
  })

  ipcMain.handle('devlog:update', (_event, id: string, data) => {
    return devLogRepo.update(id, data)
  })

  ipcMain.handle('devlog:delete', (_event, id: string) => {
    devLogRepo.delete(id)
  })

  // ==================== Settings ====================
  ipcMain.handle('settings:get', (_event, key: string) => {
    return settingsRepo.get(key)
  })

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    settingsRepo.set(key, value)
  })

  ipcMain.handle('settings:getAll', () => {
    return settingsRepo.getAll()
  })

  // ==================== File System ====================
  ipcMain.handle('fs:selectDirectory', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return null

    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
      title: '选择文件夹'
    })

    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('fs:selectFiles', async (_event, filters?: { name: string; extensions: string[] }[]) => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return []

    const result = await dialog.showOpenDialog(win, {
      properties: ['openFile', 'multiSelections'],
      title: '选择文件',
      filters: filters || [{ name: '所有文件', extensions: ['*'] }]
    })

    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('fs:getFileInfo', (_event, path: string): FileInfo => {
    return fileStorageService.getFileInfo(path)
  })

  ipcMain.handle('fs:getAbsolutePath', (_event, relativePath: string) => {
    return fileStorageService.getAbsolutePath(relativePath)
  })

  ipcMain.handle('image:getDataUrl', (_event, imagePath: string) => {
    try {
      const absPath = fileStorageService.getAbsolutePath(imagePath)
      if (!existsSync(absPath)) return null
      const data = readFileSync(absPath)
      const ext = absPath.split('.').pop()?.toLowerCase() || 'jpg'
      const mimeMap: Record<string, string> = {
        'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
        'gif': 'image/gif', 'webp': 'image/webp', 'bmp': 'image/bmp', 'svg': 'image/svg+xml'
      }
      return `data:${mimeMap[ext] || 'image/jpeg'};base64,${data.toString('base64')}`
    } catch {
      return null
    }
  })

  // ==================== Search ====================
  ipcMain.handle('search:query', (_event, query: string) => {
    return searchService.search(query)
  })

  // ==================== Tags ====================
  ipcMain.handle('tag:list', (_event, tagType?: string) => {
    return tagRepo.findAll(tagType)
  })

  ipcMain.handle('tag:create', (_event, data) => {
    return tagRepo.create(data)
  })

  ipcMain.handle('tag:update', (_event, id: string, data) => {
    return tagRepo.update(id, data)
  })

  ipcMain.handle('tag:delete', (_event, id: string) => {
    tagRepo.delete(id)
  })

  ipcMain.handle('product:getTags', (_event, productId: string) => {
    return tagRepo.getTagsForProduct(productId)
  })

  ipcMain.handle('product:setTags', (_event, productId: string, tagIds: string[]) => {
    tagRepo.setTagsForProduct(productId, tagIds)
  })

  ipcMain.handle('product:listByTag', (_event, tagId: string) => {
    return tagRepo.getProductsByTag(tagId)
  })

  // ==================== Series ====================
  ipcMain.handle('series:list', (_event, categoryId?: string) => {
    return seriesRepo.findAll(categoryId)
  })

  ipcMain.handle('series:getById', (_event, id: string) => {
    return seriesRepo.findById(id) || null
  })

  ipcMain.handle('series:create', (_event, data) => {
    return seriesRepo.create(data)
  })

  ipcMain.handle('series:update', (_event, id: string, data) => {
    return seriesRepo.update(id, data)
  })

  ipcMain.handle('series:delete', (_event, id: string) => {
    seriesRepo.delete(id)
  })

  ipcMain.handle('series:getProducts', (_event, seriesId: string) => {
    return seriesRepo.getProducts(seriesId)
  })

  // ==================== Status ====================
  ipcMain.handle('product:changeStatus', (_event, id: string, newStatus: string, notes?: string) => {
    return productRepo.changeStatus(id, newStatus, notes)
  })

  ipcMain.handle('product:statusLog', (_event, productId: string) => {
    return statusLogRepo.findByProduct(productId)
  })

  ipcMain.handle('product:availableTransitions', (_event, status: string) => {
    return statusTransitionService.getAvailableTransitions(status)
  })

  ipcMain.handle('status:allLabels', () => {
    return statusTransitionService.getAllStatuses().map(s => ({
      value: s,
      label: statusTransitionService.getStatusLabel(s)
    }))
  })

  // ==================== User & Permission ====================
  ipcMain.handle('user:list', () => {
    return userRepo.findAll()
  })

  ipcMain.handle('user:getCurrent', () => {
    return userRepo.getCurrent()
  })

  ipcMain.handle('user:switch', (_event, userId: string) => {
    userRepo.setCurrent(userId)
    return userRepo.getCurrent()
  })

  ipcMain.handle('user:checkPermission', (_event, permission: string) => {
    return permissionService.hasPermission(permissionService.getCurrentUserRole(), permission)
  })

  ipcMain.handle('operationLog:list', (_event, limit?: number) => {
    return operationLogRepo.findAll(limit ?? 100)
  })

  // ==================== Query (shared folder browser) ====================
  function getQueryDataPath(): string {
    const custom = settingsRepo.get('query_data_path')
    return custom || '\\\\192.168.1.240\\斯米帝文件\\9、成品类产品'
  }

  ipcMain.handle('query:categories', () => {
    try {
      const dataPath = getQueryDataPath()
      const dirs = readdirSync(dataPath, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => ({ name: d.name }))
      return dirs
    } catch { return [] }
  })

  ipcMain.handle('query:products', (_event, category: string) => {
    try {
      const catPath = join(getQueryDataPath(), category)
      if (!existsSync(catPath)) return []
      const products = readdirSync(catPath, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => {
          const prodPath = join(catPath, d.name)
          const docTypes = readdirSync(prodPath, { withFileTypes: true })
            .filter(dt => dt.isDirectory() && !dt.name.includes('报价'))
          let totalDocs = 0
          const docList = docTypes.map(dt => {
            const count = readdirSync(join(prodPath, dt.name), { withFileTypes: true })
              .filter(f => f.isFile()).length
            totalDocs += count
            return { name: dt.name, count }
          })
          return { name: d.name, documentCount: totalDocs, docTypes: docList }
        })
      return products
    } catch { return [] }
  })

  ipcMain.handle('query:documents', (_event, category: string, product: string) => {
    try {
      const prodPath = join(getQueryDataPath(), category, product)
      if (!existsSync(prodPath)) return []
      const docTypes = readdirSync(prodPath, { withFileTypes: true })
        .filter(d => d.isDirectory() && !d.name.includes('报价'))
        .map(d => {
          const dtPath = join(prodPath, d.name)
          const files = readdirSync(dtPath, { withFileTypes: true })
            .filter(f => f.isFile())
            .map(f => {
              const fp = join(dtPath, f.name)
              const stat = statSync(fp)
              return { name: f.name, size: stat.size, date: stat.mtime.toISOString().slice(0, 10), ext: extname(f.name).toLowerCase() }
            })
          return { docType: d.name, files }
        })
      return docTypes
    } catch { return [] }
  })

  ipcMain.handle('query:search', (_event, query: string) => {
    try {
      if (!query) return []
      const q = query.toLowerCase()
      const results: Array<{ category: string; name: string; documentCount: number }> = []
      const dataPath = getQueryDataPath()
      const categories = readdirSync(dataPath, { withFileTypes: true }).filter(d => d.isDirectory())
      for (const cat of categories) {
        const catPath = join(dataPath, cat.name)
        const products = readdirSync(catPath, { withFileTypes: true }).filter(d => d.isDirectory())
        for (const prod of products) {
          if (prod.name.toLowerCase().includes(q)) {
            let docCount = 0
            const prodPath = join(catPath, prod.name)
            const docTypes = readdirSync(prodPath, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.includes('报价'))
            for (const dt of docTypes) {
              docCount += readdirSync(join(prodPath, dt.name), { withFileTypes: true }).filter(f => f.isFile()).length
            }
            results.push({ category: cat.name, name: prod.name, documentCount: docCount })
          }
        }
      }
      return results
    } catch { return [] }
  })

  ipcMain.handle('query:stats', () => {
    try {
      const dataPath = getQueryDataPath()
      let cats = 0, prods = 0, docs = 0
      const categories = readdirSync(dataPath, { withFileTypes: true }).filter(d => d.isDirectory())
      cats = categories.length
      for (const cat of categories) {
        const products = readdirSync(join(dataPath, cat.name), { withFileTypes: true }).filter(d => d.isDirectory())
        prods += products.length
        for (const prod of products) {
          const docTypes = readdirSync(join(dataPath, cat.name, prod.name), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.includes('报价'))
          for (const dt of docTypes) {
            docs += readdirSync(join(dataPath, cat.name, prod.name, dt.name), { withFileTypes: true }).filter(f => f.isFile()).length
          }
        }
      }
      return { categories: cats, products: prods, documents: docs }
    } catch { return { categories: 0, products: 0, documents: 0 } }
  })

  ipcMain.handle('query:openFile', (_event, relativePath: string) => {
    const fullPath = join(getQueryDataPath(), relativePath)
    if (existsSync(fullPath)) {
      shell.openPath(fullPath)
    }
  })

  ipcMain.handle('query:getDataPath', () => {
    return getQueryDataPath()
  })

  // ==================== Import ====================
  ipcMain.handle('import:fromFolder', async (_event, sourceDir: string) => {
    return importService.importFromFolder(sourceDir)
  })

  // ==================== Stats ====================
  ipcMain.handle('stats:get', () => {
    return statsService.getStats()
  })

  // ==================== BOM Panels ====================
  ipcMain.handle('bom:panelList', (_event, productId: string) => {
    return bomPanelRepo.findByProduct(productId)
  })
  ipcMain.handle('bom:panelCreate', (_event, data) => {
    const panel = bomPanelRepo.create(data)
    logOperation('create', 'bom_panel', panel.id)
    return panel
  })
  ipcMain.handle('bom:panelUpdate', (_event, id: string, data) => {
    return bomPanelRepo.update(id, data)
  })
  ipcMain.handle('bom:panelDelete', (_event, id: string) => {
    bomPanelRepo.delete(id)
    logOperation('delete', 'bom_panel', id)
  })

  // ==================== BOM Hardware ====================
  ipcMain.handle('bom:hardwareList', (_event, productId: string) => {
    return bomHardwareRepo.findByProduct(productId)
  })
  ipcMain.handle('bom:hardwareCreate', (_event, data) => {
    const hw = bomHardwareRepo.create(data)
    logOperation('create', 'bom_hardware', hw.id)
    return hw
  })
  ipcMain.handle('bom:hardwareUpdate', (_event, id: string, data) => {
    return bomHardwareRepo.update(id, data)
  })
  ipcMain.handle('bom:hardwareDelete', (_event, id: string) => {
    bomHardwareRepo.delete(id)
    logOperation('delete', 'bom_hardware', id)
  })

  // ==================== Product Colors ====================
  ipcMain.handle('product:colorList', (_event, productId: string) => {
    return productColorRepo.findByProduct(productId)
  })
  ipcMain.handle('product:colorCreate', (_event, data) => {
    return productColorRepo.create(data)
  })
  ipcMain.handle('product:colorUpdate', (_event, id: string, data) => {
    return productColorRepo.update(id, data)
  })
  ipcMain.handle('product:colorDelete', (_event, id: string) => {
    productColorRepo.delete(id)
  })

  // ==================== Packaging ====================
  ipcMain.handle('packaging:planList', (_event, productId: string) => {
    return packagingPlanRepo.findByProduct(productId)
  })
  ipcMain.handle('packaging:planCreate', (_event, data) => {
    return packagingPlanRepo.create(data)
  })
  ipcMain.handle('packaging:planUpdate', (_event, id: string, data) => {
    return packagingPlanRepo.update(id, data)
  })
  ipcMain.handle('packaging:planDelete', (_event, id: string) => {
    packagingPlanRepo.delete(id)
  })
  ipcMain.handle('packaging:detailList', (_event, planId: string) => {
    return packagingPlanRepo.getDetails(planId)
  })
  ipcMain.handle('packaging:detailCreate', (_event, data) => {
    return packagingPlanRepo.addDetail(data)
  })
  ipcMain.handle('packaging:detailUpdate', (_event, id: string, data) => {
    return packagingPlanRepo.updateDetail(id, data)
  })
  ipcMain.handle('packaging:detailDelete', (_event, id: string) => {
    packagingPlanRepo.removeDetail(id)
  })

  // ==================== Warehouse ====================
  ipcMain.handle('warehouse:list', (_event, type?: string) => {
    return type ? warehouseRepo.findByType(type) : warehouseRepo.findAll()
  })
  ipcMain.handle('warehouse:getById', (_event, id: string) => {
    return warehouseRepo.findById(id) || null
  })
  ipcMain.handle('warehouse:create', (_event, data) => {
    return warehouseRepo.create(data)
  })
  ipcMain.handle('warehouse:update', (_event, id: string, data) => {
    return warehouseRepo.update(id, data)
  })
  ipcMain.handle('warehouse:delete', (_event, id: string) => {
    warehouseRepo.delete(id)
  })

  // ==================== Storage Locations ====================
  ipcMain.handle('location:list', (_event, warehouseId: string) => {
    return locationRepo.findByWarehouse(warehouseId)
  })
  ipcMain.handle('location:create', (_event, data) => {
    return locationRepo.create(data)
  })
  ipcMain.handle('location:delete', (_event, id: string) => {
    locationRepo.delete(id)
  })

  // ==================== Inventory Finished ====================
  ipcMain.handle('inventory:finishedList', (_event, warehouseId?: string) => {
    return inventoryFinishedRepo.findAll(warehouseId)
  })
  ipcMain.handle('inventory:finishedByProduct', (_event, productId: string) => {
    return inventoryFinishedRepo.findByProduct(productId)
  })
  ipcMain.handle('inventory:finishedSetSafety', (_event, productId: string, warehouseId: string, qty: number) => {
    inventoryFinishedRepo.setSafetyStock(productId, warehouseId, qty)
  })

  // ==================== Inventory Panels ====================
  ipcMain.handle('inventory:panelList', (_event, warehouseId?: string) => {
    return inventoryPanelRepo.findAll(warehouseId)
  })

  // ==================== Inventory Hardware ====================
  ipcMain.handle('inventory:hardwareList', (_event, warehouseId?: string) => {
    return inventoryHardwareRepo.findAll(warehouseId)
  })

  // ==================== Stock Transactions ====================
  ipcMain.handle('stock:transactionList', (_event, limit?: number) => {
    return stockTransactionRepo.findAll(limit ?? 100)
  })
  ipcMain.handle('stock:transactionItems', (_event, transactionId: string) => {
    return stockTransactionRepo.getItems(transactionId)
  })

  // ==================== Stock In/Out ====================
  ipcMain.handle('stock:stockIn', (_event, data: {
    inventoryType: 'finished' | 'panel' | 'hardware'
    warehouseId: string
    items: { itemId: string; quantity: number; unitCost?: number }[]
    referenceType?: string
    referenceId?: string
    notes?: string
  }) => {
    return inventoryService.stockIn(data.inventoryType, data.warehouseId, data.items,
      data.referenceType, data.referenceId,
      undefined, data.notes)
  })

  ipcMain.handle('stock:stockOut', (_event, data: {
    inventoryType: 'finished' | 'panel' | 'hardware'
    warehouseId: string
    items: { itemId: string; quantity: number; unitCost?: number }[]
    referenceType?: string
    referenceId?: string
    notes?: string
  }) => {
    return inventoryService.stockOut(data.inventoryType, data.warehouseId, data.items,
      data.referenceType, data.referenceId,
      undefined, data.notes)
  })

  ipcMain.handle('inventory:alerts', () => {
    return inventoryService.getAlerts()
  })

  // ==================== MRP ====================
  ipcMain.handle('mrp:calculate', (_event, productId: string, targetQty: number, panelWhId?: string, hwWhId?: string) => {
    return mrpService.calculate(productId, targetQty, panelWhId, hwWhId)
  })
  ipcMain.handle('mrp:runFull', (_event, panelWhId?: string, hwWhId?: string) => {
    return mrpService.runFullMrp(panelWhId, hwWhId)
  })

  // ==================== Customer ====================
  ipcMain.handle('customer:list', () => {
    return customerRepo.findAll()
  })
  ipcMain.handle('customer:getById', (_event, id: string) => {
    return customerRepo.findById(id) || null
  })
  ipcMain.handle('customer:search', (_event, query: string) => {
    return customerRepo.search(query)
  })
  ipcMain.handle('customer:create', (_event, data) => {
    const c = customerRepo.create(data)
    logOperation('create', 'customer', c.id)
    return c
  })
  ipcMain.handle('customer:update', (_event, id: string, data) => {
    return customerRepo.update(id, data)
  })
  ipcMain.handle('customer:delete', (_event, id: string) => {
    customerRepo.delete(id)
    logOperation('delete', 'customer', id)
  })

  // ==================== Supplier ====================
  ipcMain.handle('supplier:list', () => {
    return supplierRepo.findAll()
  })
  ipcMain.handle('supplier:getById', (_event, id: string) => {
    return supplierRepo.findById(id) || null
  })
  ipcMain.handle('supplier:search', (_event, query: string) => {
    return supplierRepo.search(query)
  })
  ipcMain.handle('supplier:create', (_event, data) => {
    const s = supplierRepo.create(data)
    logOperation('create', 'supplier', s.id)
    return s
  })
  ipcMain.handle('supplier:update', (_event, id: string, data) => {
    return supplierRepo.update(id, data)
  })
  ipcMain.handle('supplier:delete', (_event, id: string) => {
    supplierRepo.delete(id)
    logOperation('delete', 'supplier', id)
  })

  // ==================== Sales Orders ====================
  ipcMain.handle('salesOrder:list', () => salesOrderRepo.findAll())
  ipcMain.handle('salesOrder:getById', (_event, id: string) => salesOrderRepo.findById(id) || null)
  ipcMain.handle('salesOrder:getItems', (_event, orderId: string) => salesOrderRepo.getItems(orderId))
  ipcMain.handle('salesOrder:create', (_event, data) => {
    const so = salesOrderRepo.create(data)
    logOperation('create', 'sales_order', so.id)
    return so
  })
  ipcMain.handle('salesOrder:addItem', (_event, data) => salesOrderRepo.addItem(data))
  ipcMain.handle('salesOrder:updateItem', (_event, id: string, data) => { salesOrderRepo.updateItem(id, data) })
  ipcMain.handle('salesOrder:removeItem', (_event, id: string) => { salesOrderRepo.removeItem(id) })
  ipcMain.handle('salesOrder:updateStatus', (_event, id: string, status: string) => { salesOrderRepo.updateStatus(id, status) })
  ipcMain.handle('salesOrder:delete', (_event, id: string) => { salesOrderRepo.delete(id) })

  // ==================== Delivery ====================
  ipcMain.handle('delivery:list', () => deliveryRepo.findAll())
  ipcMain.handle('delivery:getById', (_event, id: string) => deliveryRepo.findById(id) || null)
  ipcMain.handle('delivery:getBySalesOrder', (_event, orderId: string) => deliveryRepo.findBySalesOrder(orderId))
  ipcMain.handle('delivery:getItems', (_event, deliveryId: string) => deliveryRepo.getItems(deliveryId))
  ipcMain.handle('delivery:create', (_event, data) => {
    const d = deliveryRepo.create(data)
    logOperation('create', 'delivery', d.id)
    return d
  })
  ipcMain.handle('delivery:addItem', (_event, data) => deliveryRepo.addItem(data))
  ipcMain.handle('delivery:updateStatus', (_event, id: string, status: string) => { deliveryRepo.updateStatus(id, status) })

  // ==================== Purchase Orders ====================
  ipcMain.handle('purchaseOrder:list', () => purchaseOrderRepo.findAll())
  ipcMain.handle('purchaseOrder:getById', (_event, id: string) => purchaseOrderRepo.findById(id) || null)
  ipcMain.handle('purchaseOrder:getItems', (_event, orderId: string) => purchaseOrderRepo.getItems(orderId))
  ipcMain.handle('purchaseOrder:create', (_event, data) => {
    const po = purchaseOrderRepo.create(data)
    logOperation('create', 'purchase_order', po.id)
    return po
  })
  ipcMain.handle('purchaseOrder:addItem', (_event, data) => purchaseOrderRepo.addItem(data))
  ipcMain.handle('purchaseOrder:removeItem', (_event, id: string) => { purchaseOrderRepo.removeItem(id) })
  ipcMain.handle('purchaseOrder:receiveItem', (_event, id: string, qty: number) => { purchaseOrderRepo.receiveItem(id, qty) })
  ipcMain.handle('purchaseOrder:updateStatus', (_event, id: string, status: string) => { purchaseOrderRepo.updateStatus(id, status) })
  ipcMain.handle('purchaseOrder:delete', (_event, id: string) => { purchaseOrderRepo.delete(id) })

  // ==================== Supplier Prices ====================
  ipcMain.handle('supplierPrice:list', (_event, supplierId: string) => supplierPriceRepo.findBySupplier(supplierId))
  ipcMain.handle('supplierPrice:findByMaterial', (_event, code: string) => supplierPriceRepo.findByMaterial(code))
  ipcMain.handle('supplierPrice:create', (_event, data) => supplierPriceRepo.create(data))
  ipcMain.handle('supplierPrice:update', (_event, id: string, data) => { supplierPriceRepo.update(id, data) })
  ipcMain.handle('supplierPrice:delete', (_event, id: string) => { supplierPriceRepo.delete(id) })

  // ==================== Finance ====================
  ipcMain.handle('finance:receivableList', () => receivableRepo.findAll())
  ipcMain.handle('finance:receivableCreate', (_event, data) => { receivableRepo.create(data) })
  ipcMain.handle('finance:receivableReceive', (_event, id: string, amount: number) => { receivableRepo.receive(id, amount) })
  ipcMain.handle('finance:payableList', () => payableRepo.findAll())
  ipcMain.handle('finance:payableCreate', (_event, data) => { payableRepo.create(data) })
  ipcMain.handle('finance:payablePay', (_event, id: string, amount: number) => { payableRepo.pay(id, amount) })
  ipcMain.handle('finance:paymentList', () => paymentRepo.findAll())
  ipcMain.handle('finance:paymentCreate', (_event, data) => {
    const pm = paymentRepo.create(data)
    // Auto-update receivable/payable
    if (data.reference_type === 'receivable') {
      receivableRepo.receive(data.reference_id, data.amount)
    } else if (data.reference_type === 'payable') {
      payableRepo.pay(data.reference_id, data.amount)
    }
    return pm
  })
  ipcMain.handle('finance:expenseList', () => expenseRepo.findAll())
  ipcMain.handle('finance:expenseCreate', (_event, data) => {
    const ex = expenseRepo.create(data)
    logOperation('create', 'expense', ex.id)
    return ex
  })
  ipcMain.handle('finance:expenseUpdate', (_event, id: string, data) => { expenseRepo.update(id, data) })
  ipcMain.handle('finance:expenseDelete', (_event, id: string) => { expenseRepo.delete(id) })
  ipcMain.handle('finance:dashboard', () => {
    const receivables = receivableRepo.findAll() as any[]
    const payables = payableRepo.findAll() as any[]
    const totalReceivable = receivables.reduce((s: number, r: any) => s + (r.amount - r.received_amount), 0)
    const totalPayable = payables.reduce((s: number, r: any) => s + (r.amount - r.paid_amount), 0)
    return { totalReceivable, totalPayable, receivableCount: receivables.length, payableCount: payables.length }
  })
}
