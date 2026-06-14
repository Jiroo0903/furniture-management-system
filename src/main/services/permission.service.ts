import { userRepo } from '../database/repositories/user.repo'

export type Permission = string

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ['*'],
  designer: [
    'product:read', 'product:write',
    'document:read', 'document:write',
    'devlog:read', 'devlog:write',
    'series:read', 'tag:read',
    'category:read',
    'bom:read', 'bom:write'
  ],
  sales_manager: [
    'product:read', 'customer:read', 'customer:write',
    'inventory:read', 'document:read',
    'category:read', 'series:read'
  ],
  salesperson: [
    'product:read', 'customer:read',
    'inventory:read', 'category:read'
  ],
  purchaser: [
    'product:read', 'supplier:read', 'supplier:write',
    'inventory:read', 'inventory:write',
    'category:read', 'series:read'
  ],
  production_supervisor: [
    'product:read', 'document:read',
    'series:read', 'tag:read',
    'category:read', 'bom:read',
    'inventory:read', 'inventory:write'
  ],
  warehouse_admin: [
    'product:read', 'document:read', 'document:write',
    'series:read', 'tag:read',
    'category:read', 'bom:read',
    'inventory:read', 'inventory:write'
  ],
  accountant: [
    'product:read', 'customer:read', 'supplier:read',
    'inventory:read', 'category:read'
  ]
}

export const permissionService = {
  hasPermission(userRole: string, permission: string): boolean {
    const perms = ROLE_PERMISSIONS[userRole]
    if (!perms) return false
    if (perms.includes('*')) return true
    return perms.includes(permission)
  },

  getCurrentUserRole(): string {
    const user = userRepo.getCurrent()
    return user?.role || ''
  },

  getCurrentUserId(): string {
    const user = userRepo.getCurrent()
    return user?.id || ''
  },

  getCurrentUsername(): string {
    const user = userRepo.getCurrent()
    return user?.username || ''
  }
}
