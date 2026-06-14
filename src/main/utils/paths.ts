import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import { settingsRepo } from '../database/repositories/settings.repo'

const DEFAULT_STORAGE_DIR = 'D:\\06_成品产品'

export function getStorageBasePath(): string {
  const customPath = settingsRepo.get('storage_path')
  return customPath || DEFAULT_STORAGE_DIR
}

export function setStorageBasePath(path: string): void {
  settingsRepo.set('storage_path', path)
}

export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true })
  }
}

export function getCategoryPath(categoryName: string): string {
  return join(getStorageBasePath(), categoryName)
}

export function getProductPath(categoryName: string, productCode: string, productName: string): string {
  const safeName = `${productCode}_${productName.replace(/[\\/:*?"<>|]/g, '_')}`
  return join(getCategoryPath(categoryName), safeName)
}

export function getDocTypePath(
  categoryName: string,
  productCode: string,
  productName: string,
  docTypeSortOrder: number,
  docTypeName: string
): string {
  const productPath = getProductPath(categoryName, productCode, productName)
  const safeName = `${String(docTypeSortOrder).padStart(2, '0')}_${docTypeName.replace(/[\\/:*?"<>|]/g, '_')}`
  return join(productPath, safeName)
}

export function getThumbnailPath(): string {
  const thumbPath = join(getStorageBasePath(), '_thumbnails')
  ensureDir(thumbPath)
  return thumbPath
}

export function ensureStorageStructure(): void {
  ensureDir(getStorageBasePath())
  ensureDir(getThumbnailPath())
}
