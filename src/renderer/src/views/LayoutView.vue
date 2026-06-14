<template>
  <div class="app-shell">
    <TitleBar />
    <div class="app-body">
      <!-- Sidebar -->
      <aside class="app-sidebar" :class="{ 'is-collapsed': isCollapse }">
        <nav class="sidebar-nav">
          <template v-for="group in navGroups" :key="group.title">
            <div class="nav-group-title">{{ group.title }}</div>
            <router-link
              v-for="item in group.items"
              :key="item.path"
              :to="item.path"
              class="nav-item"
              :class="{ active: activeMenu === item.path }"
              :title="isCollapse ? item.label : ''"
            >
              <el-icon :size="20"><component :is="item.icon" /></el-icon>
              <span class="nav-label">{{ item.label }}</span>
            </router-link>
          </template>
        </nav>

        <!-- Sidebar footer -->
        <div class="sidebar-footer">
          <div v-show="!isCollapse" class="sidebar-user">
            <UserSwitcher />
          </div>
          <button class="collapse-btn" @click="toggleTheme" :title="isDark ? '切换到亮色主题' : '切换到暗色主题'">
            <el-icon :size="16">
              <Sunny v-if="isDark" />
              <Moon v-else />
            </el-icon>
            <span v-show="!isCollapse" class="collapse-label">{{ isDark ? '亮色主题' : '暗色主题' }}</span>
          </button>
          <button class="collapse-btn" @click="isCollapse = !isCollapse" :title="isCollapse ? '展开侧边栏' : '折叠侧边栏'">
            <el-icon :size="18">
              <DArrowLeft v-if="!isCollapse" />
              <DArrowRight v-else />
            </el-icon>
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="app-main">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
    <StatusBar />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  HomeFilled, Goods, Grid, Clock, Search,
  Setting, DArrowLeft, DArrowRight,
  Sunny, Moon, Box, User, Van, Sell, ShoppingCart, Money, DataAnalysis, Ship, TrendCharts
} from '@element-plus/icons-vue'
import TitleBar from '../components/layout/TitleBar.vue'
import StatusBar from '../components/layout/StatusBar.vue'
import UserSwitcher from '../components/user/UserSwitcher.vue'

const route = useRoute()

const isCollapse = ref(false)
const isDark = ref(false)

const navGroups = [
  {
    title: '看板中心',
    items: [
      { path: '/home', label: '首页', icon: HomeFilled },
      { path: '/sales-dashboard', label: '销售看板', icon: TrendCharts },
      { path: '/production-dashboard', label: '生产看板', icon: DataAnalysis },
      { path: '/inventory-dashboard', label: '库存仪表', icon: Box }
    ]
  },
  {
    title: '产品中心',
    items: [
      { path: '/products', label: '产品管理', icon: Goods },
      { path: '/categories', label: '系列管理', icon: Grid },
      { path: '/query', label: '资料查询', icon: Search },
      { path: '/devlog', label: '开发日志', icon: Clock }
    ]
  },
  {
    title: '销售管理',
    items: [
      { path: '/customers', label: '客户管理', icon: User },
      { path: '/sales-orders', label: '销售订单', icon: Sell },
      { path: '/deliveries', label: '发货管理', icon: Ship }
    ]
  },
  {
    title: '采购管理',
    items: [
      { path: '/suppliers', label: '供应商管理', icon: Van },
      { path: '/purchase-orders', label: '采购订单', icon: ShoppingCart }
    ]
  },
  {
    title: '库存管理',
    items: [
      { path: '/inventory', label: '库存管理', icon: Box },
      { path: '/mrp', label: 'MRP运算', icon: DataAnalysis }
    ]
  },
  {
    title: '财务管理',
    items: [
      { path: '/finance', label: '财务对账', icon: Money }
    ]
  },
  {
    title: '系统设置',
    items: [
      { path: '/users', label: '用户管理', icon: Setting },
      { path: '/settings', label: '系统设置', icon: Setting }
    ]
  }
]

const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/home')) return '/home'
  if (path.startsWith('/sales-dashboard')) return '/sales-dashboard'
  if (path.startsWith('/production-dashboard')) return '/production-dashboard'
  if (path.startsWith('/inventory-dashboard')) return '/inventory-dashboard'
  if (path.startsWith('/products')) return '/products'
  if (path.startsWith('/categories')) return '/categories'
  if (path.startsWith('/devlog')) return '/devlog'
  if (path.startsWith('/inventory')) return '/inventory'
  if (path.startsWith('/customers')) return '/customers'
  if (path.startsWith('/suppliers')) return '/suppliers'
  if (path.startsWith('/sales-orders')) return '/sales-orders'
  if (path.startsWith('/purchase-orders')) return '/purchase-orders'
  if (path.startsWith('/deliveries')) return '/deliveries'
  if (path.startsWith('/mrp')) return '/mrp'
  if (path.startsWith('/finance')) return '/finance'
  if (path.startsWith('/query')) return '/query'
  if (path.startsWith('/users')) return '/users'
  if (path.startsWith('/settings')) return '/settings'
  return '/home'
})

async function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme')
  if (current === 'dark') {
    document.documentElement.removeAttribute('data-theme')
    isDark.value = false
    await window.api.settingsSet('theme', 'light')
  } else {
    document.documentElement.setAttribute('data-theme', 'dark')
    isDark.value = true
    await window.api.settingsSet('theme', 'dark')
  }
}

async function loadCategories() {
  try {
    categories.value = await window.api.categoryList()
  } catch {
    // Silently handle
  }
}

onMounted(async () => {
  try {
    const theme = await window.api.settingsGet('theme')
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark')
      isDark.value = true
    }
  } catch { /* settings not available yet */ }
})
</script>

<style lang="scss" scoped>
.app-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

// ==================== Sidebar ====================
.app-sidebar {
  width: var(--sidebar-width);
  flex-shrink: 0;
  background: var(--color-bg-sidebar-solid);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  transition: width var(--transition-normal);

  @supports (backdrop-filter: blur(var(--acrylic-blur))) {
    background: var(--acrylic-bg);
    backdrop-filter: blur(var(--acrylic-blur));
    -webkit-backdrop-filter: blur(var(--acrylic-blur));
  }

  &.is-collapsed {
    width: var(--sidebar-width-collapsed);

    .nav-item {
      justify-content: center;
      padding: 0;
    }

    .nav-label {
      display: none;
    }
  }
}

// --- Navigation ---
.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-sm);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.nav-group-title {
  font-size: var(--font-size-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-sidebar);
  opacity: 0.6;
  padding: var(--space-sm) var(--space-md) var(--space-xs);
  letter-spacing: 0.5px;
  margin-top: var(--space-sm);
  white-space: nowrap;

  .is-collapsed & {
    display: none;
  }

  &:first-child {
    margin-top: 0;
  }
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  height: 36px;
  padding: 0 var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-text-sidebar);
  text-decoration: none;
  transition: all var(--transition-fast);
  cursor: pointer;
  margin-bottom: 2px;

  &:hover {
    background: var(--color-bg-sidebar-hover);
    color: var(--color-text-inverse);
  }

  &.active {
    background: var(--color-bg-sidebar-active);
    color: var(--color-text-inverse);
  }

  .el-icon {
    flex-shrink: 0;
  }
}

.nav-label {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-regular);
  white-space: nowrap;
  overflow: hidden;
}

// --- Footer ---
.sidebar-footer {
  border-top: 1px solid var(--color-border-subtle);
  padding: var(--space-sm);
}

.sidebar-user {
  padding: var(--space-xs) var(--space-sm);
  margin-bottom: var(--space-xs);
}

.collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 32px;
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-sidebar);
  cursor: pointer;
  transition: all var(--transition-fast);

  &:hover {
    background: var(--color-bg-sidebar-hover);
    color: var(--color-text-inverse);
  }
}

// ==================== Main Content ====================
.app-main {
  flex: 1;
  overflow-y: auto;
  background: var(--color-bg-base);
  padding: var(--content-padding);
}
</style>
