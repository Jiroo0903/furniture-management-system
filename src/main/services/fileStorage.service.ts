import { copyFileSync, existsSync, mkdirSync, renameSync, unlinkSync, statSync, readdirSync } from 'fs'
import { basename, join, extname, relative } from 'path'
import {
  ensureDir,
  getDocTypePath,
  getProductPath,
  getStorageBasePath,
  getThumbnailPath,
  ensureStorageStructure
} from '../utils/paths'

export interface FileInfo {
  name: string
  path: string
  size: number
  mtime: string
  ext: string
}

export const fileStorageService = {
  init(): void {
    ensureStorageStructure()
  },

  storeDocument(
    sourcePath: string,
    categoryName: string,
    productCode: string,
    productName: string,
    docTypeSortOrder: number,
    docTypeName: string,
    version: number
  ): string {
    const docTypePath = getDocTypePath(categoryName, productCode, productName, docTypeSortOrder, docTypeName)
    ensureDir(docTypePath)

    const ext = extname(sourcePath)
    const baseName = basename(sourcePath, ext)
    const safeName = baseName.replace(/[\\/:*?"<>|]/g, '_')
    const newFileName = `v${version}_${safeName}${ext}`
    const destPath = join(docTypePath, newFileName)

    // If a file with same name exists, add number suffix
    if (existsSync(destPath)) {
      let counter = 1
      const altName = `v${version}_${safeName}_${counter}${ext}`
      const altPath = join(docTypePath, altName)
      copyFileSync(sourcePath, altPath)
      return altPath
    }

    copyFileSync(sourcePath, destPath)
    return destPath
  },

  deleteFile(filePath: string): void {
    const fullPath = join(getStorageBasePath(), filePath)
    if (existsSync(fullPath)) {
      unlinkSync(fullPath)
    }
  },

  deleteFolderIfEmpty(folderPath: string): void {
    const fullPath = join(getStorageBasePath(), folderPath)
    if (existsSync(fullPath)) {
      try {
        const files = readdirSync(fullPath)
        if (files.length === 0) {
          // Don't delete folder automatically to preserve structure
        }
      } catch {
        // Folder doesn't exist or can't be read
      }
    }
  },

  getAbsolutePath(relativePath: string): string {
    return join(getStorageBasePath(), relativePath)
  },

  ensureProductFolders(
    categoryName: string,
    productCode: string,
    productName: string,
    docTypes: Array<{ sort_order: number; name: string; children?: Array<{ sort_order: number; name: string }> }>
  ): void {
    const productPath = getProductPath(categoryName, productCode, productName)
    ensureDir(productPath)

    for (const dt of docTypes) {
      if (dt.children && dt.children.length > 0) {
        // Parent with sub-items: create parent and sub-folders
        const parentPath = `${String(dt.sort_order).padStart(2, '0')}_${dt.name.replace(/[\\/:*?"<>|]/g, '_')}`
        ensureDir(join(productPath, parentPath))
        for (const child of dt.children) {
          const childPath = `${String(child.sort_order).padStart(2, '0')}_${child.name.replace(/[\\/:*?"<>|]/g, '_')}`
          ensureDir(join(productPath, parentPath, childPath))
        }
      } else {
        const docPath = `${String(dt.sort_order).padStart(2, '0')}_${dt.name.replace(/[\\/:*?"<>|]/g, '_')}`
        ensureDir(join(productPath, docPath))
      }
    }
  },

  getFileInfo(filePath: string): FileInfo {
    const stat = statSync(filePath)
    return {
      name: basename(filePath),
      path: filePath,
      size: stat.size,
      mtime: stat.mtime.toISOString(),
      ext: extname(filePath).toLowerCase()
    }
  },

  storeProductImage(
    sourcePath: string,
    categoryName: string,
    productCode: string,
    productName: string
  ): string {
    const productPath = getProductPath(categoryName, productCode, productName)
    ensureDir(productPath)

    const ext = extname(sourcePath).toLowerCase() || '.jpg'
    const destName = `product_image${ext}`
    const destPath = join(productPath, destName)

    copyFileSync(sourcePath, destPath)
    return relative(getStorageBasePath(), destPath)
  }
}
