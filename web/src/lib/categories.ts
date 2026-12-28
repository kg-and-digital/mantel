import type { Category } from './types'

export const CATEGORIES: { value: Category; label: string; className: string }[] = [
  { value: 'maintenance', label: 'Maintenance', className: 'bg-maintenance-bg text-maintenance-fg' },
  { value: 'repair', label: 'Repair', className: 'bg-repair-bg text-repair-fg' },
  { value: 'improvement', label: 'Improvement', className: 'bg-improvement-bg text-improvement-fg' },
  { value: 'alteration', label: 'Alteration', className: 'bg-alteration-bg text-alteration-fg' },
  { value: 'other', label: 'Other', className: 'bg-other-bg text-other-fg' },
]

export function categoryInfo(value: Category) {
  return CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[4]
}
