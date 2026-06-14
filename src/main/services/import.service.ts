import { readdirSync, statSync, existsSync, copyFileSync } from 'fs'
import { join, basename, extname } from 'path'
import { categoryRepo } from '../database/repositories/category.repo'
import { productRepo } from '../database/repositories/product.repo'
import { seriesRepo } from '../database/repositories/series.repo'
import { documentRepo } from '../database/repositories/document.repo'
import { fileStorageService } from './fileStorage.service'

export interface ImportProgress {
  phase: string
  current: number
  total: number
  detail: string
  error?: string
}

export interface ImportResult {
  categoriesCreated: number
  seriesCreated: number
  productsCreated: number
  productsSkipped: number
  documentsImported: number
  errors: string[]
}

// Parse product folder name into { code, series, name }
// Patterns: "263520_RIVO 48_三掩门三柜桶衣柜" or "未建编01_原木风鞋柜"
function parseProductFolder(folderName: string): {
  product_code: string
  series_name: string | null
  product_name: string
} {
  const parts = folderName.split('_')

  // First part looks like a product code (6 digits or starts with 未建编)
  const firstIsCode = /^\d{6}$/.test(parts[0]) || /^未建编\d+$/.test(parts[0])

  if (!firstIsCode) {
    return { product_code: folderName, series_name: null, product_name: folderName }
  }

  const code = parts[0]
  const rest = parts.slice(1)

  // Try to detect series: RIVO followed by a number
  // "RIVO 48" → series, "RIVO 六门..." → series
  if (rest.length >= 2 && rest[0] === 'RIVO' && /^\d+$/.test(rest[1])) {
    // Standard: code_RIVO_NN_rest
    const seriesName = `${rest[0]} ${rest[1]}`
    const productName = rest.slice(2).join('_')
    return { product_code: code, series_name: seriesName, product_name: productName || folderName }
  }

  if (rest.length >= 1 && rest[0] === 'RIVO') {
    // code_RIVO_rest (e.g., "263589_RIVO 六门单柜桶高身圆弧电视组合柜")
    // But split by _ gives ["263589", "RIVO", "六门单柜桶高身圆弧电视组合柜"]
    // So series is "RIVO", product_name is rest[1..]
    const productName = rest.slice(1).join('_')
    return { product_code: code, series_name: 'RIVO', product_name: productName || folderName }
  }

  // No series detected, rest is product name
  return { product_code: code, series_name: null, product_name: rest.join('_') || folderName }
}

export const importService = {
  async importFromFolder(
    sourceDir: string,
    onProgress?: (progress: ImportProgress) => void
  ): Promise<ImportResult> {
    const result: ImportResult = {
      categoriesCreated: 0,
      seriesCreated: 0,
      productsCreated: 0,
      productsSkipped: 0,
      documentsImported: 0,
      errors: []
    }

    if (!existsSync(sourceDir)) {
      result.errors.push(`目录不存在: ${sourceDir}`)
      return result
    }

    // Get all document types from DB (already seeded)
    const allDocTypes = documentRepo.getDocTypes()
    const docTypeMap = new Map<number, { id: string; name: string; is_required: number }>()
    for (const dt of allDocTypes) {
      docTypeMap.set(dt.sort_order, { id: dt.id, name: dt.name, is_required: dt.is_required })
    }

    // Get document type tree for sub-folder handling
    const docTypeTree = documentRepo.getDocTypeTree()

    // Build child doc type map: parent_sort_order -> [child doc types]
    const childDocTypes = new Map<number, Array<{ sort_order: number; name: string; id: string }>>()
    for (const parent of docTypeTree) {
      if (parent.children.length > 0) {
        childDocTypes.set(
          parent.sort_order,
          parent.children.map((c) => ({ sort_order: c.sort_order, name: c.name, id: c.id }))
        )
      }
    }

    // Phase 1: Enumerate
    const categoryDirs = readdirSync(sourceDir, { withFileTypes: true }).filter(
      (d) => d.isDirectory() && !d.name.startsWith('.')
    )

    if (categoryDirs.length === 0) {
      result.errors.push('源目录中没有找到分类文件夹')
      return result
    }

    // Count total products for progress
    let totalProducts = 0
    const catProducts: Array<{ catDir: string; prodDir: string }> = []
    for (const cat of categoryDirs) {
      const catPath = join(sourceDir, cat.name)
      const prods = readdirSync(catPath, { withFileTypes: true }).filter(
        (d) => d.isDirectory() && !d.name.startsWith('.')
      )
      for (const prod of prods) {
        catProducts.push({ catDir: cat.name, prodDir: prod.name })
      }
      totalProducts += prods.length
    }

    if (totalProducts === 0) {
      result.errors.push('没有找到产品文件夹')
      return result
    }

    onProgress?.({ phase: '准备导入', current: 0, total: totalProducts, detail: `发现 ${totalProducts} 个产品` })

    let processed = 0

    // Process each category
    for (const catEntry of categoryDirs) {
      const categoryName = catEntry.name
      const catPath = join(sourceDir, categoryName)

      // Find or create category
      let category = categoryRepo.findAll().find((c) => c.name === categoryName)
      if (!category) {
        category = categoryRepo.create({ name: categoryName, sort_order: categoryRepo.findAll().length })
        result.categoriesCreated++
      }

      const productDirs = readdirSync(catPath, { withFileTypes: true }).filter(
        (d) => d.isDirectory() && !d.name.startsWith('.')
      )

      for (const prodEntry of productDirs) {
        const folderName = prodEntry.name
        const prodPath = join(catPath, folderName)
        processed++

        // Parse folder name
        const parsed = parseProductFolder(folderName)
        onProgress?.({
          phase: '导入产品',
          current: processed,
          total: totalProducts,
          detail: `[${processed}/${totalProducts}] ${parsed.product_code} ${parsed.product_name}`
        })

        // Skip if product code already exists
        const existing = productRepo.findByCode(parsed.product_code)
        if (existing) {
          result.productsSkipped++
          result.errors.push(`${parsed.product_code}: 产品编码已存在，跳过`)
          continue
        }

        // Find or create series
        let seriesId: string | null = null
        if (parsed.series_name) {
          let series = seriesRepo.findAll().find((s) => s.name === parsed.series_name)
          if (!series) {
            series = seriesRepo.create({
              category_id: category.id,
              name: parsed.series_name,
              sort_order: seriesRepo.findAll().length
            })
            result.seriesCreated++
          }
          seriesId = series.id
        }

        // Detect product image
        let imagePath: string | null = null
        for (const ext of ['.jpg', '.jpeg', '.png']) {
          const imgFile = join(prodPath, `product_image${ext}`)
          if (existsSync(imgFile)) {
            imagePath = fileStorageService.storeProductImage(
              imgFile,
              categoryName,
              parsed.product_code,
              parsed.product_name
            )
            break
          }
        }

        // Create product
        let product
        try {
          product = productRepo.create({
            category_id: category.id,
            series_id: seriesId,
            product_code: parsed.product_code,
            product_name: parsed.product_name,
            status: 'production' // Existing products default to production status
          })

          // Update image path if found
          if (imagePath) {
            productRepo.update(product.id, { image_path: imagePath })
          }

          result.productsCreated++
        } catch (err) {
          result.errors.push(`${parsed.product_code}: 创建产品失败 - ${(err as Error).message}`)
          continue
        }

        // Ensure folder structure for product
        fileStorageService.ensureProductFolders(
          categoryName,
          product.product_code,
          product.product_name,
          docTypeTree.map((t) => ({
            sort_order: t.sort_order,
            name: t.name,
            children: t.children
          }))
        )

        // Process document type folders
        const docTypeFolders = readdirSync(prodPath, { withFileTypes: true }).filter(
          (d) => d.isDirectory()
        )

        for (const dtFolder of docTypeFolders) {
          const dtMatch = dtFolder.name.match(/^(\d+)_/)
          if (!dtMatch) continue

          const sortOrder = parseInt(dtMatch[1], 10)
          const dtFolderPath = join(prodPath, dtFolder.name)

          // Check if this is a parent doc type with children
          const children = childDocTypes.get(sortOrder)

          if (children && children.length > 0) {
            // Parent type: process sub-folders matched to child doc types
            const subFolders = readdirSync(dtFolderPath, { withFileTypes: true }).filter(
              (d) => d.isDirectory()
            )

            for (const subFolder of subFolders) {
              const subMatch = subFolder.name.match(/^(\d+)_/)
              if (!subMatch) continue
              const subSortOrder = parseInt(subMatch[1], 10)
              const childType = children.find((c) => c.sort_order === subSortOrder)
              if (!childType) continue

              const subFolderPath = join(dtFolderPath, subFolder.name)
              const files = readdirSync(subFolderPath, { withFileTypes: true }).filter(
                (f) => f.isFile() && !f.name.startsWith('.')
              )

              for (const file of files) {
                try {
                  const filePath = join(subFolderPath, file.name)
                  const stat = statSync(filePath)

                  // Strip version prefix from filename for display
                  const displayName = file.name.replace(/^v\d+_/, '')

                  // Copy file to managed storage
                  const ext = extname(file.name)
                  const safeBase = basename(file.name, ext).replace(/[\\/:*?"<>|]/g, '_')
                  const destFileName = `v1_${safeBase}${ext}`

                  // Build destination: productPath/08_包装方案/01_分包方案/v1_xxx.pdf
                  const storageProductPath = fileStorageService.getAbsolutePath(
                    `${categoryName}/${product.product_code}_${product.product_name.replace(/[\\/:*?"<>|]/g, '_')}`
                  )
                  const parentFolderName = `${String(sortOrder).padStart(2, '0')}_${docTypeMap.get(sortOrder)?.name.replace(/[\\/:*?"<>|]/g, '_') || dtFolder.name}`
                  const childFolderName = `${String(subSortOrder).padStart(2, '0')}_${childType.name.replace(/[\\/:*?"<>|]/g, '_')}`
                  const destDir = join(storageProductPath, parentFolderName, childFolderName)
                  const destPath = join(destDir, destFileName)

                  copyFileSync(filePath, destPath)

                  documentRepo.create({
                    product_id: product!.id,
                    document_type_id: childType.id,
                    file_name: displayName,
                    file_path: destPath,
                    file_size: stat.size
                  })
                  result.documentsImported++
                } catch (err) {
                  result.errors.push(
                    `${parsed.product_code}/${dtFolder.name}/${subFolder.name}/${file.name}: ${(err as Error).message}`
                  )
                }
              }
            }
          } else {
            // Regular doc type: process files directly
            const docType = docTypeMap.get(sortOrder)
            if (!docType) continue

            const files = readdirSync(dtFolderPath, { withFileTypes: true }).filter(
              (f) => f.isFile() && !f.name.startsWith('.')
            )

            for (const file of files) {
              try {
                const filePath = join(dtFolderPath, file.name)
                const stat = statSync(filePath)

                // Strip version prefix for display name
                const displayName = file.name.replace(/^v\d+_/, '')

                // Copy file to managed storage
                const docTypeName = docType.name.replace(/[\\/:*?"<>|]/g, '_')
                const storageProductPath = fileStorageService.getAbsolutePath(
                  `${categoryName}/${product!.product_code}_${product!.product_name.replace(/[\\/:*?"<>|]/g, '_')}`
                )
                const folderName = `${String(sortOrder).padStart(2, '0')}_${docTypeName}`
                const destDir = join(storageProductPath, folderName)

                const ext = extname(file.name)
                const safeBase = basename(file.name, ext).replace(/[\\/:*?"<>|]/g, '_')
                const destFileName = `v1_${safeBase}${ext}`
                const destPath = join(destDir, destFileName)

                copyFileSync(filePath, destPath)

                documentRepo.create({
                  product_id: product!.id,
                  document_type_id: docType.id,
                  file_name: displayName,
                  file_path: destPath,
                  file_size: stat.size
                })
                result.documentsImported++
              } catch (err) {
                result.errors.push(
                  `${parsed.product_code}/${dtFolder.name}/${file.name}: ${(err as Error).message}`
                )
              }
            }
          }
        }
      }
    }

    onProgress?.({
      phase: '完成',
      current: totalProducts,
      total: totalProducts,
      detail: `导入完成: ${result.productsCreated} 产品, ${result.documentsImported} 文档, ${result.productsSkipped} 跳过`
    })

    return result
  }
}
