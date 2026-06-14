import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      component: () => import('../views/LayoutView.vue'),
      redirect: '/home',
      children: [
        {
          path: 'home',
          name: 'Home',
          component: () => import('../views/HomeView.vue'),
          meta: { title: '首页' }
        },
        {
          path: 'sales-dashboard',
          name: 'SalesDashboard',
          component: () => import('../views/SalesDashboardView.vue'),
          meta: { title: '销售看板' }
        },
        {
          path: 'production-dashboard',
          name: 'ProductionDashboard',
          component: () => import('../views/ProductionDashboardView.vue'),
          meta: { title: '生产看板' }
        },
        {
          path: 'inventory-dashboard',
          name: 'InventoryDashboard',
          component: () => import('../views/InventoryDashboardView.vue'),
          meta: { title: '库存仪表盘' }
        },
        {
          path: 'products',
          name: 'ProductList',
          component: () => import('../views/ProductListView.vue'),
          meta: { title: '产品管理' }
        },
        {
          path: 'products/new',
          name: 'ProductCreate',
          component: () => import('../views/ProductFormView.vue'),
          meta: { title: '新增产品' }
        },
        {
          path: 'products/:id',
          name: 'ProductDetail',
          component: () => import('../views/ProductDetailView.vue'),
          meta: { title: '产品详情' }
        },
        {
          path: 'products/:id/edit',
          name: 'ProductEdit',
          component: () => import('../views/ProductFormView.vue'),
          meta: { title: '编辑产品' }
        },
        {
          path: 'products/:id/bom',
          name: 'ProductBOM',
          component: () => import('../views/ProductBOMView.vue'),
          meta: { title: 'BOM管理' }
        },
        {
          path: 'mrp',
          name: 'MRP',
          component: () => import('../views/MRPView.vue'),
          meta: { title: 'MRP运算' }
        },
        {
          path: 'deliveries',
          name: 'Deliveries',
          component: () => import('../views/DeliveryListView.vue'),
          meta: { title: '发货管理' }
        },
        {
          path: 'users',
          name: 'UserManage',
          component: () => import('../views/UserManageView.vue'),
          meta: { title: '用户管理' }
        },
        {
          path: 'categories',
          name: 'CategoryManage',
          component: () => import('../views/CategoryManageView.vue'),
          meta: { title: '系列管理' }
        },
        {
          path: 'series',
          name: 'SeriesManage',
          component: () => import('../views/SeriesManageView.vue'),
          meta: { title: '系列管理' }
        },
        {
          path: 'devlog',
          name: 'DevLog',
          component: () => import('../views/DevLogView.vue'),
          meta: { title: '开发日志' }
        },
        {
          path: 'query',
          name: 'Query',
          component: () => import('../views/QueryView.vue'),
          meta: { title: '资料查询' }
        },
        {
          path: 'inventory',
          name: 'Inventory',
          component: () => import('../views/InventoryListView.vue'),
          meta: { title: '库存管理' }
        },
        {
          path: 'customers',
          name: 'CustomerList',
          component: () => import('../views/CustomerListView.vue'),
          meta: { title: '客户管理' }
        },
        {
          path: 'suppliers',
          name: 'SupplierList',
          component: () => import('../views/SupplierListView.vue'),
          meta: { title: '供应商管理' }
        },
        {
          path: 'sales-orders',
          name: 'SalesOrders',
          component: () => import('../views/SalesOrderListView.vue'),
          meta: { title: '销售订单' }
        },
        {
          path: 'purchase-orders',
          name: 'PurchaseOrders',
          component: () => import('../views/PurchaseOrderListView.vue'),
          meta: { title: '采购订单' }
        },
        {
          path: 'finance',
          name: 'Finance',
          component: () => import('../views/FinanceDashboardView.vue'),
          meta: { title: '财务对账' }
        },
        {
          path: 'settings',
          name: 'Settings',
          component: () => import('../views/SettingsView.vue'),
          meta: { title: '设置' }
        }
      ]
    }
  ]
})

export default router
