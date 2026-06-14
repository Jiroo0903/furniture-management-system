import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  // Window controls
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  windowIsMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  windowOnBlur: (callback: (blurred: boolean) => void) => {
    ipcRenderer.on('window:blur', (_event, blurred: boolean) => callback(blurred))
  },
  windowOnMaximizeChange: (callback: (maximized: boolean) => void) => {
    ipcRenderer.on('window:maximize-change', (_event, maximized: boolean) => callback(maximized))
  },

  // Product
  productList: (filters?: Record<string, unknown>) =>
    ipcRenderer.invoke('product:list', filters),
  productGetById: (id: string) =>
    ipcRenderer.invoke('product:getById', id),
  productCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('product:create', data),
  productUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('product:update', id, data),
  productDelete: (id: string) =>
    ipcRenderer.invoke('product:delete', id),
  productSearch: (query: string) =>
    ipcRenderer.invoke('product:search', query),

  // Category
  categoryList: () =>
    ipcRenderer.invoke('category:list'),
  categoryGetById: (id: string) =>
    ipcRenderer.invoke('category:getById', id),
  categoryCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('category:create', data),
  categoryUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('category:update', id, data),
  categoryDelete: (id: string) =>
    ipcRenderer.invoke('category:delete', id),

  // Document Type
  docTypeTree: () =>
    ipcRenderer.invoke('doctype:tree'),

  // Document
  documentListByProduct: (productId: string, docTypeId?: string) =>
    ipcRenderer.invoke('document:listByProduct', productId, docTypeId),
  documentGetById: (id: string) =>
    ipcRenderer.invoke('document:getById', id),
  documentUpload: (productId: string, docTypeId: string, filePath: string, note?: string) =>
    ipcRenderer.invoke('document:upload', productId, docTypeId, filePath, note),
  documentDelete: (id: string) =>
    ipcRenderer.invoke('document:delete', id),
  documentGetVersions: (documentId: string) =>
    ipcRenderer.invoke('document:getVersions', documentId),
  documentDownload: (id: string, savePath: string) =>
    ipcRenderer.invoke('document:download', id, savePath),
  documentComputeMissing: (productId: string) =>
    ipcRenderer.invoke('document:computeMissing', productId),
  documentOpenFile: (filePath: string) =>
    ipcRenderer.invoke('document:openFile', filePath),
  documentOpenFolder: (folderPath: string) =>
    ipcRenderer.invoke('document:openFolder', folderPath),

  // DevLog
  devLogListByProduct: (productId: string, filters?: Record<string, unknown>) =>
    ipcRenderer.invoke('devlog:listByProduct', productId, filters),
  devLogCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('devlog:create', data),
  devLogUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('devlog:update', id, data),
  devLogDelete: (id: string) =>
    ipcRenderer.invoke('devlog:delete', id),

  // Settings
  settingsGet: (key: string) =>
    ipcRenderer.invoke('settings:get', key),
  settingsSet: (key: string, value: string) =>
    ipcRenderer.invoke('settings:set', key, value),
  settingsGetAll: () =>
    ipcRenderer.invoke('settings:getAll'),

  // File System
  fsSelectDirectory: () =>
    ipcRenderer.invoke('fs:selectDirectory'),
  fsSelectFiles: (filters?: Record<string, unknown>) =>
    ipcRenderer.invoke('fs:selectFiles', filters),
  fsGetFileInfo: (path: string) =>
    ipcRenderer.invoke('fs:getFileInfo', path),
  fsGetAbsolutePath: (relativePath: string) =>
    ipcRenderer.invoke('fs:getAbsolutePath', relativePath),
  imageGetDataUrl: (imagePath: string) =>
    ipcRenderer.invoke('image:getDataUrl', imagePath),

  // Tag
  tagList: (tagType?: string) =>
    ipcRenderer.invoke('tag:list', tagType),
  tagCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('tag:create', data),
  tagUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('tag:update', id, data),
  tagDelete: (id: string) =>
    ipcRenderer.invoke('tag:delete', id),
  productGetTags: (productId: string) =>
    ipcRenderer.invoke('product:getTags', productId),
  productSetTags: (productId: string, tagIds: string[]) =>
    ipcRenderer.invoke('product:setTags', productId, tagIds),
  productListByTag: (tagId: string) =>
    ipcRenderer.invoke('product:listByTag', tagId),

  // Series
  seriesList: (categoryId?: string) =>
    ipcRenderer.invoke('series:list', categoryId),
  seriesGetById: (id: string) =>
    ipcRenderer.invoke('series:getById', id),
  seriesCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('series:create', data),
  seriesUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('series:update', id, data),
  seriesDelete: (id: string) =>
    ipcRenderer.invoke('series:delete', id),
  seriesGetProducts: (seriesId: string) =>
    ipcRenderer.invoke('series:getProducts', seriesId),

  // Status
  productChangeStatus: (id: string, newStatus: string, notes?: string) =>
    ipcRenderer.invoke('product:changeStatus', id, newStatus, notes),
  productStatusLog: (productId: string) =>
    ipcRenderer.invoke('product:statusLog', productId),
  productAvailableTransitions: (status: string) =>
    ipcRenderer.invoke('product:availableTransitions', status),
  statusAllLabels: () =>
    ipcRenderer.invoke('status:allLabels'),

  // User & Permission
  userList: () =>
    ipcRenderer.invoke('user:list'),
  userGetCurrent: () =>
    ipcRenderer.invoke('user:getCurrent'),
  userSwitch: (userId: string) =>
    ipcRenderer.invoke('user:switch', userId),
  userCheckPermission: (permission: string) =>
    ipcRenderer.invoke('user:checkPermission', permission),
  operationLogList: (limit?: number) =>
    ipcRenderer.invoke('operationLog:list', limit),

  // Search
  search: (query: string) =>
    ipcRenderer.invoke('search:query', query),

  // Query (shared folder browser)
  queryCategories: () =>
    ipcRenderer.invoke('query:categories'),
  queryProducts: (category: string) =>
    ipcRenderer.invoke('query:products', category),
  queryDocuments: (category: string, product: string) =>
    ipcRenderer.invoke('query:documents', category, product),
  querySearch: (query: string) =>
    ipcRenderer.invoke('query:search', query),
  queryStats: () =>
    ipcRenderer.invoke('query:stats'),
  queryOpenFile: (relativePath: string) =>
    ipcRenderer.invoke('query:openFile', relativePath),
  queryGetDataPath: () =>
    ipcRenderer.invoke('query:getDataPath'),

  // Import
  importFromFolder: (sourceDir: string) =>
    ipcRenderer.invoke('import:fromFolder', sourceDir),

  // Stats (for dashboard)
  statsGet: () =>
    ipcRenderer.invoke('stats:get'),

  // BOM Panels
  bomPanelList: (productId: string) =>
    ipcRenderer.invoke('bom:panelList', productId),
  bomPanelCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('bom:panelCreate', data),
  bomPanelUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('bom:panelUpdate', id, data),
  bomPanelDelete: (id: string) =>
    ipcRenderer.invoke('bom:panelDelete', id),

  // BOM Hardware
  bomHardwareList: (productId: string) =>
    ipcRenderer.invoke('bom:hardwareList', productId),
  bomHardwareCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('bom:hardwareCreate', data),
  bomHardwareUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('bom:hardwareUpdate', id, data),
  bomHardwareDelete: (id: string) =>
    ipcRenderer.invoke('bom:hardwareDelete', id),

  // Product Colors
  productColorList: (productId: string) =>
    ipcRenderer.invoke('product:colorList', productId),
  productColorCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('product:colorCreate', data),
  productColorUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('product:colorUpdate', id, data),
  productColorDelete: (id: string) =>
    ipcRenderer.invoke('product:colorDelete', id),

  // Packaging
  packagingPlanList: (productId: string) =>
    ipcRenderer.invoke('packaging:planList', productId),
  packagingPlanCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('packaging:planCreate', data),
  packagingPlanUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('packaging:planUpdate', id, data),
  packagingPlanDelete: (id: string) =>
    ipcRenderer.invoke('packaging:planDelete', id),
  packagingDetailList: (planId: string) =>
    ipcRenderer.invoke('packaging:detailList', planId),
  packagingDetailCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('packaging:detailCreate', data),
  packagingDetailUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('packaging:detailUpdate', id, data),
  packagingDetailDelete: (id: string) =>
    ipcRenderer.invoke('packaging:detailDelete', id),

  // Warehouse
  warehouseList: (type?: string) =>
    ipcRenderer.invoke('warehouse:list', type),
  warehouseGetById: (id: string) =>
    ipcRenderer.invoke('warehouse:getById', id),
  warehouseCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('warehouse:create', data),
  warehouseUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('warehouse:update', id, data),
  warehouseDelete: (id: string) =>
    ipcRenderer.invoke('warehouse:delete', id),

  // Locations
  locationList: (warehouseId: string) =>
    ipcRenderer.invoke('location:list', warehouseId),
  locationCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('location:create', data),
  locationDelete: (id: string) =>
    ipcRenderer.invoke('location:delete', id),

  // Inventory
  inventoryFinishedList: (warehouseId?: string) =>
    ipcRenderer.invoke('inventory:finishedList', warehouseId),
  inventoryFinishedByProduct: (productId: string) =>
    ipcRenderer.invoke('inventory:finishedByProduct', productId),
  inventoryFinishedSetSafety: (productId: string, warehouseId: string, qty: number) =>
    ipcRenderer.invoke('inventory:finishedSetSafety', productId, warehouseId, qty),
  inventoryPanelList: (warehouseId?: string) =>
    ipcRenderer.invoke('inventory:panelList', warehouseId),
  inventoryHardwareList: (warehouseId?: string) =>
    ipcRenderer.invoke('inventory:hardwareList', warehouseId),
  inventoryAlerts: () =>
    ipcRenderer.invoke('inventory:alerts'),

  // Stock
  stockTransactionList: (limit?: number) =>
    ipcRenderer.invoke('stock:transactionList', limit),
  stockTransactionItems: (transactionId: string) =>
    ipcRenderer.invoke('stock:transactionItems', transactionId),
  stockIn: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('stock:stockIn', data),
  stockOut: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('stock:stockOut', data),

  // MRP
  mrpCalculate: (productId: string, targetQty: number, panelWhId?: string, hwWhId?: string) =>
    ipcRenderer.invoke('mrp:calculate', productId, targetQty, panelWhId, hwWhId),
  mrpRunFull: (panelWhId?: string, hwWhId?: string) =>
    ipcRenderer.invoke('mrp:runFull', panelWhId, hwWhId),

  // Customer
  customerList: () =>
    ipcRenderer.invoke('customer:list'),
  customerGetById: (id: string) =>
    ipcRenderer.invoke('customer:getById', id),
  customerSearch: (query: string) =>
    ipcRenderer.invoke('customer:search', query),
  customerCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('customer:create', data),
  customerUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('customer:update', id, data),
  customerDelete: (id: string) =>
    ipcRenderer.invoke('customer:delete', id),

  // Supplier
  supplierList: () =>
    ipcRenderer.invoke('supplier:list'),
  supplierGetById: (id: string) =>
    ipcRenderer.invoke('supplier:getById', id),
  supplierSearch: (query: string) =>
    ipcRenderer.invoke('supplier:search', query),
  supplierCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('supplier:create', data),
  supplierUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('supplier:update', id, data),
  supplierDelete: (id: string) =>
    ipcRenderer.invoke('supplier:delete', id),

  // Sales Orders
  salesOrderList: () =>
    ipcRenderer.invoke('salesOrder:list'),
  salesOrderGetById: (id: string) =>
    ipcRenderer.invoke('salesOrder:getById', id),
  salesOrderGetItems: (orderId: string) =>
    ipcRenderer.invoke('salesOrder:getItems', orderId),
  salesOrderCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('salesOrder:create', data),
  salesOrderAddItem: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('salesOrder:addItem', data),
  salesOrderUpdateItem: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('salesOrder:updateItem', id, data),
  salesOrderRemoveItem: (id: string) =>
    ipcRenderer.invoke('salesOrder:removeItem', id),
  salesOrderUpdateStatus: (id: string, status: string) =>
    ipcRenderer.invoke('salesOrder:updateStatus', id, status),
  salesOrderDelete: (id: string) =>
    ipcRenderer.invoke('salesOrder:delete', id),

  // Delivery
  deliveryList: () =>
    ipcRenderer.invoke('delivery:list'),
  deliveryGetById: (id: string) =>
    ipcRenderer.invoke('delivery:getById', id),
  deliveryGetBySalesOrder: (orderId: string) =>
    ipcRenderer.invoke('delivery:getBySalesOrder', orderId),
  deliveryGetItems: (deliveryId: string) =>
    ipcRenderer.invoke('delivery:getItems', deliveryId),
  deliveryCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('delivery:create', data),
  deliveryAddItem: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('delivery:addItem', data),
  deliveryUpdateStatus: (id: string, status: string) =>
    ipcRenderer.invoke('delivery:updateStatus', id, status),

  // Purchase Orders
  purchaseOrderList: () =>
    ipcRenderer.invoke('purchaseOrder:list'),
  purchaseOrderGetById: (id: string) =>
    ipcRenderer.invoke('purchaseOrder:getById', id),
  purchaseOrderGetItems: (orderId: string) =>
    ipcRenderer.invoke('purchaseOrder:getItems', orderId),
  purchaseOrderCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('purchaseOrder:create', data),
  purchaseOrderAddItem: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('purchaseOrder:addItem', data),
  purchaseOrderRemoveItem: (id: string) =>
    ipcRenderer.invoke('purchaseOrder:removeItem', id),
  purchaseOrderReceiveItem: (id: string, qty: number) =>
    ipcRenderer.invoke('purchaseOrder:receiveItem', id, qty),
  purchaseOrderUpdateStatus: (id: string, status: string) =>
    ipcRenderer.invoke('purchaseOrder:updateStatus', id, status),
  purchaseOrderDelete: (id: string) =>
    ipcRenderer.invoke('purchaseOrder:delete', id),

  // Supplier Prices
  supplierPriceList: (supplierId: string) =>
    ipcRenderer.invoke('supplierPrice:list', supplierId),
  supplierPriceFindByMaterial: (code: string) =>
    ipcRenderer.invoke('supplierPrice:findByMaterial', code),
  supplierPriceCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('supplierPrice:create', data),
  supplierPriceUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('supplierPrice:update', id, data),
  supplierPriceDelete: (id: string) =>
    ipcRenderer.invoke('supplierPrice:delete', id),

  // Finance
  financeReceivableList: () =>
    ipcRenderer.invoke('finance:receivableList'),
  financeReceivableCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('finance:receivableCreate', data),
  financePayableList: () =>
    ipcRenderer.invoke('finance:payableList'),
  financePayableCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('finance:payableCreate', data),
  financePaymentList: () =>
    ipcRenderer.invoke('finance:paymentList'),
  financePaymentCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('finance:paymentCreate', data),
  financeExpenseList: () =>
    ipcRenderer.invoke('finance:expenseList'),
  financeExpenseCreate: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('finance:expenseCreate', data),
  financeExpenseUpdate: (id: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke('finance:expenseUpdate', id, data),
  financeExpenseDelete: (id: string) =>
    ipcRenderer.invoke('finance:expenseDelete', id),
  financeDashboard: () =>
    ipcRenderer.invoke('finance:dashboard')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error('Failed to expose API:', error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
