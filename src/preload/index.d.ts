import { ElectronAPI } from '@electron-toolkit/preload'

interface Product {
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

interface Series {
  id: string
  category_id: string
  name: string
  description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

interface ProductCategory {
  id: string
  name: string
  description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

interface DocTypeTreeNode {
  id: string
  parent_id: string | null
  name: string
  sort_order: number
  is_required: boolean
  children: DocTypeTreeNode[]
}

interface Document {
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

interface DocumentVersion {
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

interface DevLogEntry {
  id: string
  product_id: string
  log_date: string
  title: string
  content: string
  log_type: 'general' | 'milestone' | 'issue' | 'decision'
  attachments: string | null
  created_at: string
  updated_at: string
}

interface FileInfo {
  name: string
  path: string
  size: number
  mtime: string
  ext: string
}

interface MissingDoc {
  doc_type_id: string
  doc_type_name: string
  is_required: boolean
}

interface Tag {
  id: string
  tag_type: 'material' | 'space' | 'style'
  name: string
  sort_order: number
  created_at: string
}

interface StatusLogEntry {
  id: string
  product_id: string
  from_status: string | null
  to_status: string
  notes: string | null
  changed_at: string
}

interface User {
  id: string
  username: string
  display_name: string
  role: 'admin' | 'designer' | 'sales_manager' | 'salesperson' | 'purchaser' | 'production_supervisor' | 'warehouse_admin' | 'accountant'
  is_active: number
  created_at: string
}

interface OperationLog {
  id: string
  user_id: string | null
  username: string | null
  action: string
  entity_type: string
  entity_id: string | null
  details: string | null
  created_at: string
}

interface ImportResult {
  categoriesCreated: number
  seriesCreated: number
  productsCreated: number
  productsSkipped: number
  documentsImported: number
  errors: string[]
}

interface DashboardStats {
  totalProducts: number
  totalDocuments: number
  recentUpdates: number
  missingDocs: number
}

// ========== Phase 2: BOM & Inventory & Partner types ==========

interface BomPanel {
  id: string
  product_id: string
  panel_name: string
  panel_code: string
  material_type: string
  length_mm: number
  width_mm: number
  thickness_mm: number
  quantity: number
  edge_banding: string | null
  drilling_notes: string | null
  grain_direction: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

interface BomHardware {
  id: string
  product_id: string
  hardware_name: string
  hardware_code: string
  specification: string | null
  unit: string
  quantity_per_set: number
  supplier_id: string | null
  unit_cost: number | null
  sort_order: number
  created_at: string
  updated_at: string
}

interface ProductColor {
  id: string
  product_id: string
  color_code: string
  color_name: string
  color_sample_path: string | null
  is_default: number
  sort_order: number
}

interface PackagingPlan {
  id: string
  product_id: string
  plan_name: string
  packages_per_set: number
  total_volume_cbm: number | null
  total_weight_kg: number | null
  packaging_materials: string | null
  stacking_notes: string | null
  is_default: number
  created_at: string
}

interface PackagingDetail {
  id: string
  plan_id: string
  package_no: number
  package_type: string | null
  dimensions: string | null
  weight_kg: number | null
  contents: string | null
  sort_order: number
}

interface Warehouse {
  id: string
  name: string
  warehouse_type: 'finished' | 'panel' | 'hardware' | 'return'
  address: string | null
  is_active: number
  created_at: string
}

interface StorageLocation {
  id: string
  warehouse_id: string
  location_code: string
}

interface InventoryFinished {
  id: string
  product_id: string
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
  last_cost_price: number | null
}

interface InventoryPanel {
  id: string
  panel_code: string
  material_type: string
  length_mm: number
  width_mm: number
  thickness_mm: number
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
}

interface InventoryHardware {
  id: string
  hardware_code: string
  hardware_name: string
  specification: string | null
  unit: string
  warehouse_id: string
  location_id: string | null
  quantity: number
  locked_quantity: number
  safety_stock: number
}

interface StockTransaction {
  id: string
  transaction_no: string
  transaction_type: string
  warehouse_id: string
  reference_type: string | null
  reference_id: string | null
  operator_id: string | null
  notes: string | null
  created_at: string
}

interface StockTransactionItem {
  id: string
  transaction_id: string
  inventory_type: 'finished' | 'panel' | 'hardware'
  item_id: string
  quantity: number
  unit_cost: number | null
  location_id: string | null
  notes: string | null
}

interface MrpResult {
  productId: string
  productCode: string
  productName: string
  shortfall: number
  panels: { panelName: string; panelCode: string; requiredQty: number; inStock: number; toOrder: number }[]
  hardware: { hardwareName: string; hardwareCode: string; requiredQty: number; inStock: number; toOrder: number }[]
}

interface InventoryAlerts {
  finished: { productId: string; warehouseId: string; qty: number; safetyStock: number }[]
  panels: { panelCode: string; materialType: string; warehouseId: string; qty: number; safetyStock: number }[]
  hardware: { hardwareCode: string; warehouseId: string; qty: number; safetyStock: number }[]
}

interface Customer {
  id: string
  customer_code: string
  customer_name: string
  contact_person: string | null
  phone: string | null
  address: string | null
  customer_type: 'dealer' | 'retail' | 'project' | 'export' | null
  payment_terms: string | null
  credit_limit: number | null
  notes: string | null
  is_active: number
  created_at: string
  updated_at: string
}

interface Supplier {
  id: string
  supplier_code: string
  supplier_name: string
  supplier_type: 'panel' | 'hardware' | 'packaging' | 'logistics' | 'other' | null
  contact_person: string | null
  phone: string | null
  address: string | null
  payment_terms: string | null
  is_active: number
  notes: string | null
  created_at: string
  updated_at: string
}

interface SalesOrder {
  id: string; order_no: string; customer_id: string; order_date: string
  delivery_date: string | null; order_status: string
  total_amount: number; deposit_amount: number; payment_status: string
  salesperson_id: string | null; notes: string | null
  created_at: string; updated_at: string
}

interface SalesOrderItem {
  id: string; order_id: string; product_id: string; color_id: string | null
  quantity: number; unit_price: number; discount: number; line_total: number
  delivered_quantity: number; notes: string | null
}

interface DeliveryOrder {
  id: string; delivery_no: string; sales_order_id: string; delivery_date: string
  delivery_status: string; logistics_company: string | null; tracking_no: string | null
  freight_amount: number; notes: string | null; created_at: string
}

interface PurchaseOrder {
  id: string; order_no: string; supplier_id: string; order_date: string
  expected_date: string | null; order_status: string
  total_amount: number; paid_amount: number; payment_status: string
  purchaser_id: string | null; source_type: string | null; notes: string | null
  created_at: string; updated_at: string
}

interface PurchaseOrderItem {
  id: string; order_id: string; material_type: string; material_code: string
  material_name: string; specification: string | null; unit: string | null
  quantity: number; unit_price: number; received_quantity: number; line_total: number
}

interface SupplierPrice {
  id: string; supplier_id: string; material_type: string; material_code: string
  unit: string | null; unit_price: number; min_order_qty: number | null
  lead_time_days: number | null; is_current: number
}

interface FinanceDashboard {
  totalReceivable: number; totalPayable: number
  receivableCount: number; payableCount: number
}

interface Api {
  // Window controls
  windowMinimize: () => Promise<void>
  windowMaximize: () => Promise<void>
  windowClose: () => Promise<void>
  windowIsMaximized: () => Promise<boolean>
  windowOnBlur: (callback: (blurred: boolean) => void) => void
  windowOnMaximizeChange: (callback: (maximized: boolean) => void) => void

  productList: (filters?: Record<string, unknown>) => Promise<Product[]>
  productGetById: (id: string) => Promise<Product | null>
  productCreate: (data: Record<string, unknown>) => Promise<Product>
  productUpdate: (id: string, data: Record<string, unknown>) => Promise<Product>
  productDelete: (id: string) => Promise<void>
  productSearch: (query: string) => Promise<Product[]>

  categoryList: () => Promise<ProductCategory[]>
  categoryGetById: (id: string) => Promise<ProductCategory | null>
  categoryCreate: (data: Record<string, unknown>) => Promise<ProductCategory>
  categoryUpdate: (id: string, data: Record<string, unknown>) => Promise<ProductCategory>
  categoryDelete: (id: string) => Promise<void>

  docTypeTree: () => Promise<DocTypeTreeNode[]>

  documentListByProduct: (productId: string, docTypeId?: string) => Promise<Document[]>
  documentGetById: (id: string) => Promise<Document | null>
  documentUpload: (productId: string, docTypeId: string, filePath: string, note?: string) => Promise<Document>
  documentDelete: (id: string) => Promise<void>
  documentGetVersions: (documentId: string) => Promise<DocumentVersion[]>
  documentDownload: (id: string, savePath: string) => Promise<void>
  documentComputeMissing: (productId: string) => Promise<MissingDoc[]>
  documentOpenFile: (filePath: string) => Promise<void>
  documentOpenFolder: (folderPath: string) => Promise<void>

  devLogListByProduct: (productId: string, filters?: Record<string, unknown>) => Promise<DevLogEntry[]>
  devLogCreate: (data: Record<string, unknown>) => Promise<DevLogEntry>
  devLogUpdate: (id: string, data: Record<string, unknown>) => Promise<DevLogEntry>
  devLogDelete: (id: string) => Promise<void>

  settingsGet: (key: string) => Promise<string | null>
  settingsSet: (key: string, value: string) => Promise<void>
  settingsGetAll: () => Promise<Record<string, string>>

  fsSelectDirectory: () => Promise<string | null>
  fsSelectFiles: (filters?: Record<string, unknown>) => Promise<string[]>
  fsGetFileInfo: (path: string) => Promise<FileInfo>
  fsGetAbsolutePath: (relativePath: string) => Promise<string>
  imageGetDataUrl: (imagePath: string) => Promise<string | null>

  tagList: (tagType?: string) => Promise<Tag[]>
  tagCreate: (data: Record<string, unknown>) => Promise<Tag>
  tagUpdate: (id: string, data: Record<string, unknown>) => Promise<Tag>
  tagDelete: (id: string) => Promise<void>
  productGetTags: (productId: string) => Promise<Tag[]>
  productSetTags: (productId: string, tagIds: string[]) => Promise<void>
  productListByTag: (tagId: string) => Promise<Product[]>

  seriesList: (categoryId?: string) => Promise<Series[]>
  seriesGetById: (id: string) => Promise<Series | null>
  seriesCreate: (data: Record<string, unknown>) => Promise<Series>
  seriesUpdate: (id: string, data: Record<string, unknown>) => Promise<Series>
  seriesDelete: (id: string) => Promise<void>
  seriesGetProducts: (seriesId: string) => Promise<Product[]>

  productChangeStatus: (id: string, newStatus: string, notes?: string) => Promise<Product>
  productStatusLog: (productId: string) => Promise<StatusLogEntry[]>
  productAvailableTransitions: (status: string) => Promise<string[]>
  statusAllLabels: () => Promise<Array<{ value: string; label: string }>>

  userList: () => Promise<User[]>
  userGetCurrent: () => Promise<User | null>
  userSwitch: (userId: string) => Promise<User | null>
  userCheckPermission: (permission: string) => Promise<boolean>
  operationLogList: (limit?: number) => Promise<OperationLog[]>

  search: (query: string) => Promise<Product[]>

  queryCategories: () => Promise<Array<{ name: string }>>
  queryProducts: (category: string) => Promise<Array<{ name: string; documentCount: number; docTypes: Array<{ name: string; count: number }> }>>
  queryDocuments: (category: string, product: string) => Promise<Array<{ docType: string; files: Array<{ name: string; size: number; date: string; ext: string }> }>>
  querySearch: (query: string) => Promise<Array<{ category: string; name: string; documentCount: number }>>
  queryStats: () => Promise<{ categories: number; products: number; documents: number }>
  queryOpenFile: (relativePath: string) => Promise<void>
  queryGetDataPath: () => Promise<string>

  importFromFolder: (sourceDir: string) => Promise<ImportResult>

  statsGet: () => Promise<DashboardStats>

  // BOM Panels
  bomPanelList: (productId: string) => Promise<BomPanel[]>
  bomPanelCreate: (data: Record<string, unknown>) => Promise<BomPanel>
  bomPanelUpdate: (id: string, data: Record<string, unknown>) => Promise<BomPanel>
  bomPanelDelete: (id: string) => Promise<void>

  // BOM Hardware
  bomHardwareList: (productId: string) => Promise<BomHardware[]>
  bomHardwareCreate: (data: Record<string, unknown>) => Promise<BomHardware>
  bomHardwareUpdate: (id: string, data: Record<string, unknown>) => Promise<BomHardware>
  bomHardwareDelete: (id: string) => Promise<void>

  // Product Colors
  productColorList: (productId: string) => Promise<ProductColor[]>
  productColorCreate: (data: Record<string, unknown>) => Promise<ProductColor>
  productColorUpdate: (id: string, data: Record<string, unknown>) => Promise<ProductColor>
  productColorDelete: (id: string) => Promise<void>

  // Packaging
  packagingPlanList: (productId: string) => Promise<PackagingPlan[]>
  packagingPlanCreate: (data: Record<string, unknown>) => Promise<PackagingPlan>
  packagingPlanUpdate: (id: string, data: Record<string, unknown>) => Promise<PackagingPlan>
  packagingPlanDelete: (id: string) => Promise<void>
  packagingDetailList: (planId: string) => Promise<PackagingDetail[]>
  packagingDetailCreate: (data: Record<string, unknown>) => Promise<PackagingDetail>
  packagingDetailUpdate: (id: string, data: Record<string, unknown>) => Promise<PackagingDetail>
  packagingDetailDelete: (id: string) => Promise<void>

  // Warehouse
  warehouseList: (type?: string) => Promise<Warehouse[]>
  warehouseGetById: (id: string) => Promise<Warehouse | null>
  warehouseCreate: (data: Record<string, unknown>) => Promise<Warehouse>
  warehouseUpdate: (id: string, data: Record<string, unknown>) => Promise<Warehouse>
  warehouseDelete: (id: string) => Promise<void>

  // Locations
  locationList: (warehouseId: string) => Promise<StorageLocation[]>
  locationCreate: (data: Record<string, unknown>) => Promise<StorageLocation>
  locationDelete: (id: string) => Promise<void>

  // Inventory
  inventoryFinishedList: (warehouseId?: string) => Promise<InventoryFinished[]>
  inventoryFinishedByProduct: (productId: string) => Promise<InventoryFinished[]>
  inventoryFinishedSetSafety: (productId: string, warehouseId: string, qty: number) => Promise<void>
  inventoryPanelList: (warehouseId?: string) => Promise<InventoryPanel[]>
  inventoryHardwareList: (warehouseId?: string) => Promise<InventoryHardware[]>
  inventoryAlerts: () => Promise<InventoryAlerts>

  // Stock
  stockTransactionList: (limit?: number) => Promise<StockTransaction[]>
  stockTransactionItems: (transactionId: string) => Promise<StockTransactionItem[]>
  stockIn: (data: Record<string, unknown>) => Promise<StockTransaction>
  stockOut: (data: Record<string, unknown>) => Promise<StockTransaction>

  // MRP
  mrpCalculate: (productId: string, targetQty: number, panelWhId?: string, hwWhId?: string) => Promise<MrpResult | null>
  mrpRunFull: (panelWhId?: string, hwWhId?: string) => Promise<MrpResult[]>

  // Customer
  customerList: () => Promise<Customer[]>
  customerGetById: (id: string) => Promise<Customer | null>
  customerSearch: (query: string) => Promise<Customer[]>
  customerCreate: (data: Record<string, unknown>) => Promise<Customer>
  customerUpdate: (id: string, data: Record<string, unknown>) => Promise<Customer>
  customerDelete: (id: string) => Promise<void>

  // Supplier
  supplierList: () => Promise<Supplier[]>
  supplierGetById: (id: string) => Promise<Supplier | null>
  supplierSearch: (query: string) => Promise<Supplier[]>
  supplierCreate: (data: Record<string, unknown>) => Promise<Supplier>
  supplierUpdate: (id: string, data: Record<string, unknown>) => Promise<Supplier>
  supplierDelete: (id: string) => Promise<void>

  // Sales Orders
  salesOrderList: () => Promise<SalesOrder[]>
  salesOrderGetById: (id: string) => Promise<SalesOrder | null>
  salesOrderGetItems: (orderId: string) => Promise<SalesOrderItem[]>
  salesOrderCreate: (data: Record<string, unknown>) => Promise<SalesOrder>
  salesOrderAddItem: (data: Record<string, unknown>) => Promise<SalesOrderItem>
  salesOrderUpdateItem: (id: string, data: Record<string, unknown>) => Promise<void>
  salesOrderRemoveItem: (id: string) => Promise<void>
  salesOrderUpdateStatus: (id: string, status: string) => Promise<void>
  salesOrderDelete: (id: string) => Promise<void>

  // Delivery
  deliveryList: () => Promise<DeliveryOrder[]>
  deliveryGetById: (id: string) => Promise<DeliveryOrder | null>
  deliveryGetBySalesOrder: (orderId: string) => Promise<DeliveryOrder[]>
  deliveryGetItems: (deliveryId: string) => Promise<Array<{ id: string; delivery_id: string; order_item_id: string; quantity: number; warehouse_id: string }>>
  deliveryCreate: (data: Record<string, unknown>) => Promise<DeliveryOrder>
  deliveryAddItem: (data: Record<string, unknown>) => Promise<Record<string, unknown>>
  deliveryUpdateStatus: (id: string, status: string) => Promise<void>

  // Purchase Orders
  purchaseOrderList: () => Promise<PurchaseOrder[]>
  purchaseOrderGetById: (id: string) => Promise<PurchaseOrder | null>
  purchaseOrderGetItems: (orderId: string) => Promise<PurchaseOrderItem[]>
  purchaseOrderCreate: (data: Record<string, unknown>) => Promise<PurchaseOrder>
  purchaseOrderAddItem: (data: Record<string, unknown>) => Promise<PurchaseOrderItem>
  purchaseOrderRemoveItem: (id: string) => Promise<void>
  purchaseOrderReceiveItem: (id: string, qty: number) => Promise<void>
  purchaseOrderUpdateStatus: (id: string, status: string) => Promise<void>
  purchaseOrderDelete: (id: string) => Promise<void>

  // Supplier Prices
  supplierPriceList: (supplierId: string) => Promise<SupplierPrice[]>
  supplierPriceFindByMaterial: (code: string) => Promise<SupplierPrice[]>
  supplierPriceCreate: (data: Record<string, unknown>) => Promise<SupplierPrice>
  supplierPriceUpdate: (id: string, data: Record<string, unknown>) => Promise<void>
  supplierPriceDelete: (id: string) => Promise<void>

  // Finance
  financeReceivableList: () => Promise<Record<string, unknown>[]>
  financeReceivableCreate: (data: Record<string, unknown>) => Promise<void>
  financePayableList: () => Promise<Record<string, unknown>[]>
  financePayableCreate: (data: Record<string, unknown>) => Promise<void>
  financePaymentList: () => Promise<Record<string, unknown>[]>
  financePaymentCreate: (data: Record<string, unknown>) => Promise<Record<string, unknown>>
  financeExpenseList: () => Promise<Record<string, unknown>[]>
  financeExpenseCreate: (data: Record<string, unknown>) => Promise<Record<string, unknown>>
  financeExpenseUpdate: (id: string, data: Record<string, unknown>) => Promise<void>
  financeExpenseDelete: (id: string) => Promise<void>
  financeDashboard: () => Promise<FinanceDashboard>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
