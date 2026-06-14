import { productRepo } from '../database/repositories/product.repo'
import { bomPanelRepo, bomHardwareRepo } from '../database/repositories/bom.repo'
import { inventoryFinishedRepo, inventoryPanelRepo, inventoryHardwareRepo } from '../database/repositories/inventory.repo'

export interface MrpResult {
  productId: string
  productCode: string
  productName: string
  shortfall: number
  panels: { panelName: string; panelCode: string; requiredQty: number; inStock: number; toOrder: number }[]
  hardware: { hardwareName: string; hardwareCode: string; requiredQty: number; inStock: number; toOrder: number }[]
}

export const mrpService = {
  /**
   * 计算指定成品的缺料情况
   * @param productId 成品ID
   * @param targetQuantity 目标生产数量(套)
   * @param panelWarehouseId 板件仓库ID（默认取第一个panel仓库）
   * @param hwWarehouseId 五金仓库ID（默认取第一个hardware仓库）
   */
  calculate(
    productId: string,
    targetQuantity: number,
    panelWarehouseId?: string,
    hwWarehouseId?: string
  ): MrpResult | null {
    const product = productRepo.findById(productId)
    if (!product) return null

    const panelBom = bomPanelRepo.findByProduct(productId)
    const hwBom = bomHardwareRepo.findByProduct(productId)

    const panels = panelBom.map((bom) => {
      const stock = panelWarehouseId
        ? inventoryPanelRepo.findOne(bom.panel_code, bom.material_type, bom.length_mm, bom.width_mm, bom.thickness_mm, panelWarehouseId)
        : null
      const inStock = stock?.quantity ?? 0
      const requiredQty = bom.quantity * targetQuantity
      return {
        panelName: bom.panel_name,
        panelCode: bom.panel_code,
        requiredQty,
        inStock,
        toOrder: Math.max(0, requiredQty - inStock)
      }
    })

    const hardware = hwBom.map((bom) => {
      const stock = hwWarehouseId
        ? inventoryHardwareRepo.findOne(bom.hardware_code, hwWarehouseId)
        : null
      const inStock = stock?.quantity ?? 0
      const requiredQty = bom.quantity_per_set * targetQuantity
      return {
        hardwareName: bom.hardware_name,
        hardwareCode: bom.hardware_code,
        requiredQty,
        inStock,
        toOrder: Math.max(0, requiredQty - inStock)
      }
    })

    return {
      productId: product.id,
      productCode: product.product_code,
      productName: product.product_name,
      shortfall: Math.max(0, targetQuantity - (inventoryFinishedRepo.findByProduct(productId)
        .reduce((sum, inv) => sum + (inv.quantity - inv.locked_quantity), 0))),
      panels,
      hardware
    }
  },

  /**
   * 全量MRP：遍历所有量产中的成品，计算净需求
   */
  runFullMrp(panelWarehouseId?: string, hwWarehouseId?: string): MrpResult[] {
    const products = productRepo.findAll({ status: 'production' })
    const results: MrpResult[] = []
    for (const p of products) {
      const r = this.calculate(p.id, 1, panelWarehouseId, hwWarehouseId)
      if (r && (r.shortfall > 0 || r.panels.some(x => x.toOrder > 0) || r.hardware.some(x => x.toOrder > 0))) {
        results.push(r)
      }
    }
    return results
  }
}
