import { inventoryFinishedRepo, inventoryPanelRepo, inventoryHardwareRepo, stockTransactionRepo } from '../database/repositories/inventory.repo'

export interface StockCheckItem {
  itemId: string
  itemName: string
  systemQty: number
  actualQty: number | null
  difference: number | null
}

export const inventoryService = {
  /**
   * 成品入库（生产完工/采购到货）
   */
  stockIn(
    inventoryType: 'finished' | 'panel' | 'hardware',
    warehouseId: string,
    items: { itemId: string; quantity: number; unitCost?: number }[],
    referenceType?: string,
    referenceId?: string,
    operatorId?: string,
    notes?: string
  ) {
    const tx = stockTransactionRepo.create({
      transaction_type: referenceType === 'purchase_order' ? 'purchase_in' : 'production_in',
      warehouse_id: warehouseId,
      reference_type: referenceType,
      reference_id: referenceId,
      operator_id: operatorId,
      notes
    })

    for (const item of items) {
      if (inventoryType === 'finished') {
        inventoryFinishedRepo.increase(item.itemId, warehouseId, item.quantity, item.unitCost)
      } else if (inventoryType === 'hardware') {
        inventoryHardwareRepo.increase(item.itemId, item.itemId, warehouseId, item.quantity)
      }
      stockTransactionRepo.addItem({
        transaction_id: tx.id,
        inventory_type: inventoryType,
        item_id: item.itemId,
        quantity: item.quantity,
        unit_cost: item.unitCost
      })
    }
    return tx
  },

  /**
   * 成品出库（销售发货）
   */
  stockOut(
    inventoryType: 'finished' | 'panel' | 'hardware',
    warehouseId: string,
    items: { itemId: string; quantity: number; unitCost?: number }[],
    referenceType?: string,
    referenceId?: string,
    operatorId?: string,
    notes?: string
  ) {
    const tx = stockTransactionRepo.create({
      transaction_type: referenceType === 'sale_order' ? 'sale_out' : 'production_out',
      warehouse_id: warehouseId,
      reference_type: referenceType,
      reference_id: referenceId,
      operator_id: operatorId,
      notes
    })

    for (const item of items) {
      if (inventoryType === 'finished') {
        inventoryFinishedRepo.decrease(item.itemId, warehouseId, item.quantity)
      } else if (inventoryType === 'hardware') {
        inventoryHardwareRepo.decrease(item.itemId, warehouseId, item.quantity)
      }
      stockTransactionRepo.addItem({
        transaction_id: tx.id,
        inventory_type: inventoryType,
        item_id: item.itemId,
        quantity: -item.quantity,
        unit_cost: item.unitCost
      })
    }
    return tx
  },

  /**
   * 获取所有库存预警
   */
  getAlerts(): {
    finished: { productId: string; warehouseId: string; qty: number; safetyStock: number }[]
    panels: { panelCode: string; materialType: string; warehouseId: string; qty: number; safetyStock: number }[]
    hardware: { hardwareCode: string; warehouseId: string; qty: number; safetyStock: number }[]
  } {
    return {
      finished: inventoryFinishedRepo.getLowStock().map(r => ({
        productId: r.product_id, warehouseId: r.warehouse_id,
        qty: r.quantity, safetyStock: r.safety_stock
      })),
      panels: inventoryPanelRepo.getLowStock().map(r => ({
        panelCode: r.panel_code, materialType: r.material_type,
        warehouseId: r.warehouse_id, qty: r.quantity, safetyStock: r.safety_stock
      })),
      hardware: inventoryHardwareRepo.getLowStock().map(r => ({
        hardwareCode: r.hardware_code, warehouseId: r.warehouse_id,
        qty: r.quantity, safetyStock: r.safety_stock
      }))
    }
  }
}
