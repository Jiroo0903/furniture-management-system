import { documentRepo } from '../database/repositories/document.repo'
import { fileStorageService } from './fileStorage.service'
import { computeFileMd5 } from '../utils/fileHash'
import { getStorageBasePath } from '../utils/paths'
import { join, relative } from 'path'
import { shell } from 'electron'
import { copyFileSync, existsSync } from 'fs'

export const documentService = {
  uploadDocument(
    sourceFilePath: string,
    productId: string,
    docTypeId: string,
    categoryName: string,
    productCode: string,
    productName: string,
    docTypeSortOrder: number,
    docTypeName: string,
    note?: string
  ) {
    const existing = documentRepo.findByProductAndType(productId, docTypeId)
    const newVersion = existing ? existing.version + 1 : 1

    const destPath = fileStorageService.storeDocument(
      sourceFilePath,
      categoryName,
      productCode,
      productName,
      docTypeSortOrder,
      docTypeName,
      newVersion
    )

    // Compute relative path from storage base
    const relativePath = relative(getStorageBasePath(), destPath)

    const fileInfo = fileStorageService.getFileInfo(destPath)

    return documentRepo.create({
      product_id: productId,
      document_type_id: docTypeId,
      file_name: fileInfo.name,
      file_path: relativePath,
      file_size: fileInfo.size,
      description: note
    })
  },

  deleteDocument(documentId: string) {
    const result = documentRepo.delete(documentId)

    // Delete the current file
    if (result.file_path) {
      fileStorageService.deleteFile(result.file_path)
    }

    // Delete old version files
    for (const vp of result.version_file_paths) {
      fileStorageService.deleteFile(vp)
    }
  },

  downloadDocument(documentId: string, savePath: string) {
    const doc = documentRepo.findById(documentId)
    if (!doc) {
      throw new Error('Document not found')
    }

    const sourcePath = join(getStorageBasePath(), doc.file_path)
    if (!existsSync(sourcePath)) {
      throw new Error('File not found on disk')
    }

    copyFileSync(sourcePath, savePath)
  },

  openFile(relativePath: string) {
    const fullPath = join(getStorageBasePath(), relativePath)
    if (existsSync(fullPath)) {
      shell.openPath(fullPath)
    } else {
      throw new Error('File not found')
    }
  },

  openFolder(relativePath: string) {
    const fullPath = join(getStorageBasePath(), relativePath)
    shell.openPath(fullPath)
  },

  computeMissingDocs(productId: string) {
    const docTypes = documentRepo.getDocTypeTree()
    const existingDocs = documentRepo.findByProduct(productId)
    const existingTypeIds = new Set(existingDocs.map((d) => d.document_type_id))

    const missing: Array<{ doc_type_id: string; doc_type_name: string; is_required: boolean }> = []

    function checkNode(node: typeof docTypes[0]) {
      // Check parent
      if (!existingTypeIds.has(node.id) && node.is_required) {
        missing.push({
          doc_type_id: node.id,
          doc_type_name: node.name,
          is_required: true
        })
      }
      // Check children
      for (const child of node.children) {
        if (!existingTypeIds.has(child.id) && child.is_required) {
          missing.push({
            doc_type_id: child.id,
            doc_type_name: `${node.name} > ${child.name}`,
            is_required: true
          })
        }
      }
    }

    for (const node of docTypes) {
      checkNode(node)
    }

    return missing
  },

  async computeFileMd5(filePath: string): Promise<string> {
    return computeFileMd5(filePath)
  }
}
