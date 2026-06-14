export type ProductStatus = 'draft' | 'design' | 'prototype' | 'review' | 'trial' | 'production' | 'discontinued'

export const STATUS_LABELS: Record<ProductStatus, string> = {
  draft: '立项',
  design: '设计',
  prototype: '打样',
  review: '评审',
  trial: '试产',
  production: '量产',
  discontinued: '停产'
}

const VALID_TRANSITIONS: Record<ProductStatus, ProductStatus[]> = {
  draft: ['design'],
  design: ['prototype'],
  prototype: ['review'],
  review: ['trial', 'design'],
  trial: ['production'],
  production: ['discontinued'],
  discontinued: []
}

export const statusTransitionService = {
  canTransition(from: string, to: string): boolean {
    return VALID_TRANSITIONS[from as ProductStatus]?.includes(to as ProductStatus) ?? false
  },

  getAvailableTransitions(status: string): ProductStatus[] {
    return VALID_TRANSITIONS[status as ProductStatus] || []
  },

  getStatusLabel(status: string): string {
    return STATUS_LABELS[status as ProductStatus] || status
  },

  getAllStatuses(): ProductStatus[] {
    return ['draft', 'design', 'prototype', 'review', 'trial', 'production', 'discontinued']
  }
}
