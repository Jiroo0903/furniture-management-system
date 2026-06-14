import { ref, readonly } from 'vue'
import type { User } from '../../preload/index.d'

const currentUser = ref<User | null>(null)

export function usePermission() {
  async function loadCurrentUser() {
    currentUser.value = await window.api.userGetCurrent()
  }

  async function can(permission: string): Promise<boolean> {
    if (!currentUser.value) return false
    return window.api.userCheckPermission(permission)
  }

  async function canAny(permissions: string[]): Promise<boolean> {
    for (const p of permissions) {
      if (await can(p)) return true
    }
    return false
  }

  function isAdmin(): boolean {
    return currentUser.value?.role === 'admin'
  }

  async function switchUser(userId: string) {
    currentUser.value = await window.api.userSwitch(userId)
  }

  return {
    currentUser: readonly(currentUser),
    loadCurrentUser,
    can,
    canAny,
    isAdmin,
    switchUser
  }
}
