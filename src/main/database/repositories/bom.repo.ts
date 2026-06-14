import { getDb, saveDatabase } from '../connection'
import { randomUUID } from 'crypto'

// ==================== Panel BOM ====================
export interface BomPanelRow {
  id: string
  product_id: string
  panel_name: string
  panel_code: string
  material_type: string
  length_mm: number
  width_mm: number
  thickness_mm: number
  quantity: number
  edge_banding: string | null
  drilling_notes: string | null
  grain_direction: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export const bomPanelRepo = {
  findByProduct(productId: string): BomPanelRow[] {
    return getDb()
      .prepare('SELECT * FROM bom_panels WHERE product_id = ? ORDER BY sort_order')
      .all([productId]) as unknown as BomPanelRow[]
  },

  findById(id: string): BomPanelRow | undefined {
    return getDb().prepare('SELECT * FROM bom_panels WHERE id = ?').get([id]) as BomPanelRow | undefined
  },

  create(data: {
    product_id: string
    panel_name: string
    panel_code: string
    material_type: string
    length_mm: number
    width_mm: number
    thickness_mm: number
    quantity?: number
    edge_banding?: string
    drilling_notes?: string
    grain_direction?: string
    sort_order?: number
  }): BomPanelRow {
    const id = randomUUID()
    getDb()
      .prepare(`INSERT INTO bom_panels (id, product_id, panel_name, panel_code, material_type,
        length_mm, width_mm, thickness_mm, quantity, edge_banding, drilling_notes, grain_direction, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.product_id, data.panel_name, data.panel_code, data.material_type,
        data.length_mm, data.width_mm, data.thickness_mm, data.quantity ?? 1,
        data.edge_banding || null, data.drilling_notes || null, data.grain_direction || null,
        data.sort_order ?? 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<BomPanelRow, 'id' | 'product_id' | 'created_at'>>): BomPanelRow {
    const sets: string[] = []
    const params: unknown[] = []
    const fields = ['panel_name', 'panel_code', 'material_type', 'length_mm', 'width_mm', 'thickness_mm',
      'quantity', 'edge_banding', 'drilling_notes', 'grain_direction', 'sort_order']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) {
        sets.push(`${f} = ?`)
        params.push((data as Record<string, unknown>)[f])
      }
    }
    if (sets.length) {
      sets.push("updated_at = datetime('now','localtime')")
      params.push(id)
      getDb().prepare(`UPDATE bom_panels SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM bom_panels WHERE id = ?').run([id])
    saveDatabase()
  },

  deleteByProduct(productId: string): void {
    getDb().prepare('DELETE FROM bom_panels WHERE product_id = ?').run([productId])
    saveDatabase()
  }
}

// ==================== Hardware BOM ====================
export interface BomHardwareRow {
  id: string
  product_id: string
  hardware_name: string
  hardware_code: string
  specification: string | null
  unit: string
  quantity_per_set: number
  supplier_id: string | null
  unit_cost: number | null
  sort_order: number
  created_at: string
  updated_at: string
}

export const bomHardwareRepo = {
  findByProduct(productId: string): BomHardwareRow[] {
    return getDb()
      .prepare('SELECT * FROM bom_hardware WHERE product_id = ? ORDER BY sort_order')
      .all([productId]) as unknown as BomHardwareRow[]
  },

  findById(id: string): BomHardwareRow | undefined {
    return getDb().prepare('SELECT * FROM bom_hardware WHERE id = ?').get([id]) as BomHardwareRow | undefined
  },

  create(data: {
    product_id: string
    hardware_name: string
    hardware_code: string
    specification?: string
    unit?: string
    quantity_per_set: number
    supplier_id?: string
    unit_cost?: number
    sort_order?: number
  }): BomHardwareRow {
    const id = randomUUID()
    getDb()
      .prepare(`INSERT INTO bom_hardware (id, product_id, hardware_name, hardware_code,
        specification, unit, quantity_per_set, supplier_id, unit_cost, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.product_id, data.hardware_name, data.hardware_code,
        data.specification || null, data.unit ?? '个', data.quantity_per_set,
        data.supplier_id || null, data.unit_cost ?? null, data.sort_order ?? 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<BomHardwareRow, 'id' | 'product_id' | 'created_at'>>): BomHardwareRow {
    const sets: string[] = []
    const params: unknown[] = []
    const fields = ['hardware_name', 'hardware_code', 'specification', 'unit', 'quantity_per_set',
      'supplier_id', 'unit_cost', 'sort_order']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) {
        sets.push(`${f} = ?`)
        params.push((data as Record<string, unknown>)[f])
      }
    }
    if (sets.length) {
      sets.push("updated_at = datetime('now','localtime')")
      params.push(id)
      getDb().prepare(`UPDATE bom_hardware SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM bom_hardware WHERE id = ?').run([id])
    saveDatabase()
  },

  deleteByProduct(productId: string): void {
    getDb().prepare('DELETE FROM bom_hardware WHERE product_id = ?').run([productId])
    saveDatabase()
  }
}

// ==================== Product Colors ====================
export interface ProductColorRow {
  id: string
  product_id: string
  color_code: string
  color_name: string
  color_sample_path: string | null
  is_default: number
  sort_order: number
}

export const productColorRepo = {
  findByProduct(productId: string): ProductColorRow[] {
    return getDb()
      .prepare('SELECT * FROM product_colors WHERE product_id = ? ORDER BY sort_order')
      .all([productId]) as unknown as ProductColorRow[]
  },

  findById(id: string): ProductColorRow | undefined {
    return getDb().prepare('SELECT * FROM product_colors WHERE id = ?').get([id]) as ProductColorRow | undefined
  },

  create(data: {
    product_id: string
    color_code: string
    color_name: string
    color_sample_path?: string
    is_default?: boolean
    sort_order?: number
  }): ProductColorRow {
    const id = randomUUID()
    getDb()
      .prepare(`INSERT INTO product_colors (id, product_id, color_code, color_name, color_sample_path, is_default, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.product_id, data.color_code, data.color_name,
        data.color_sample_path || null, data.is_default ? 1 : 0, data.sort_order ?? 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<ProductColorRow, 'id' | 'product_id'>>): ProductColorRow {
    const sets: string[] = []
    const params: unknown[] = []
    const fields = ['color_code', 'color_name', 'color_sample_path', 'is_default', 'sort_order']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) {
        sets.push(`${f} = ?`)
        params.push((data as Record<string, unknown>)[f])
      }
    }
    if (sets.length) {
      params.push(id)
      getDb().prepare(`UPDATE product_colors SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM product_colors WHERE id = ?').run([id])
    saveDatabase()
  }
}

// ==================== Packaging Plans ====================
export interface PackagingPlanRow {
  id: string
  product_id: string
  plan_name: string
  packages_per_set: number
  total_volume_cbm: number | null
  total_weight_kg: number | null
  packaging_materials: string | null
  stacking_notes: string | null
  is_default: number
  created_at: string
}

export interface PackagingDetailRow {
  id: string
  plan_id: string
  package_no: number
  package_type: string | null
  dimensions: string | null
  weight_kg: number | null
  contents: string | null
  sort_order: number
}

export const packagingPlanRepo = {
  findByProduct(productId: string): PackagingPlanRow[] {
    return getDb()
      .prepare('SELECT * FROM packaging_plans WHERE product_id = ? ORDER BY is_default DESC')
      .all([productId]) as unknown as PackagingPlanRow[]
  },

  findById(id: string): PackagingPlanRow | undefined {
    return getDb().prepare('SELECT * FROM packaging_plans WHERE id = ?').get([id]) as PackagingPlanRow | undefined
  },

  getDetails(planId: string): PackagingDetailRow[] {
    return getDb()
      .prepare('SELECT * FROM packaging_details WHERE plan_id = ? ORDER BY sort_order')
      .all([planId]) as unknown as PackagingDetailRow[]
  },

  create(data: {
    product_id: string
    plan_name: string
    packages_per_set?: number
    total_volume_cbm?: number
    total_weight_kg?: number
    packaging_materials?: string
    stacking_notes?: string
    is_default?: boolean
  }): PackagingPlanRow {
    const id = randomUUID()
    getDb()
      .prepare(`INSERT INTO packaging_plans (id, product_id, plan_name, packages_per_set,
        total_volume_cbm, total_weight_kg, packaging_materials, stacking_notes, is_default)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.product_id, data.plan_name, data.packages_per_set ?? 1,
        data.total_volume_cbm ?? null, data.total_weight_kg ?? null,
        data.packaging_materials || null, data.stacking_notes || null,
        data.is_default ? 1 : 0])
    saveDatabase()
    return this.findById(id)!
  },

  update(id: string, data: Partial<Omit<PackagingPlanRow, 'id' | 'product_id' | 'created_at'>>): PackagingPlanRow {
    const sets: string[] = []
    const params: unknown[] = []
    const fields = ['plan_name', 'packages_per_set', 'total_volume_cbm', 'total_weight_kg',
      'packaging_materials', 'stacking_notes', 'is_default']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) {
        sets.push(`${f} = ?`)
        params.push((data as Record<string, unknown>)[f])
      }
    }
    if (sets.length) {
      params.push(id)
      getDb().prepare(`UPDATE packaging_plans SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return this.findById(id)!
  },

  delete(id: string): void {
    getDb().prepare('DELETE FROM packaging_details WHERE plan_id = ?').run([id])
    getDb().prepare('DELETE FROM packaging_plans WHERE id = ?').run([id])
    saveDatabase()
  },

  // ---- Packaging Details ----
  addDetail(data: {
    plan_id: string
    package_no: number
    package_type?: string
    dimensions?: string
    weight_kg?: number
    contents?: string
    sort_order?: number
  }): PackagingDetailRow {
    const id = randomUUID()
    getDb()
      .prepare(`INSERT INTO packaging_details (id, plan_id, package_no, package_type, dimensions, weight_kg, contents, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run([id, data.plan_id, data.package_no, data.package_type || null, data.dimensions || null,
        data.weight_kg ?? null, data.contents || null, data.sort_order ?? 0])
    saveDatabase()
    return getDb().prepare('SELECT * FROM packaging_details WHERE id = ?').get([id]) as unknown as PackagingDetailRow
  },

  updateDetail(id: string, data: Partial<Omit<PackagingDetailRow, 'id' | 'plan_id'>>): PackagingDetailRow {
    const sets: string[] = []
    const params: unknown[] = []
    const fields = ['package_no', 'package_type', 'dimensions', 'weight_kg', 'contents', 'sort_order']
    for (const f of fields) {
      if (data[f as keyof typeof data] !== undefined) {
        sets.push(`${f} = ?`)
        params.push((data as Record<string, unknown>)[f])
      }
    }
    if (sets.length) {
      params.push(id)
      getDb().prepare(`UPDATE packaging_details SET ${sets.join(', ')} WHERE id = ?`).run(params)
      saveDatabase()
    }
    return getDb().prepare('SELECT * FROM packaging_details WHERE id = ?').get([id]) as unknown as PackagingDetailRow
  },

  removeDetail(id: string): void {
    getDb().prepare('DELETE FROM packaging_details WHERE id = ?').run([id])
    saveDatabase()
  }
}
