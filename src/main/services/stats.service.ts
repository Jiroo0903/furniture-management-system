import { productRepo } from '../database/repositories/product.repo'
import { documentRepo } from '../database/repositories/document.repo'

export const statsService = {
  getStats() {
    const products = productRepo.findAll()
    const { totalDocuments, recentUpdates } = documentRepo.getStats()

    // Count missing required docs across all products
    let missingDocs = 0
    const docTypes = documentRepo.getDocTypeTree()
    const requiredTypeIds: string[] = []

    function collectRequired(node: typeof docTypes[0]) {
      if (node.is_required) requiredTypeIds.push(node.id)
      for (const child of node.children) {
        if (child.is_required) requiredTypeIds.push(child.id)
      }
    }
    for (const node of docTypes) {
      collectRequired(node)
    }

    for (const product of products) {
      const docs = documentRepo.findByProduct(product.id)
      const existingIds = new Set(docs.map((d) => d.document_type_id))
      for (const rtId of requiredTypeIds) {
        if (!existingIds.has(rtId)) {
          missingDocs++
        }
      }
    }

    return {
      totalProducts: products.length,
      totalDocuments,
      recentUpdates,
      missingDocs
    }
  }
}
