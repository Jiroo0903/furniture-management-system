import { productRepo } from '../database/repositories/product.repo'

export const searchService = {
  search(query: string) {
    if (!query || query.trim().length === 0) {
      return []
    }
    return productRepo.search(query.trim())
  }
}
