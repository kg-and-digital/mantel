import type { Category } from './types'

export const CATEGORIES: { value: Category; label: string; className: string }[] = [
  { value: 'maintenance', label: 'Maintenance', className: 'bg-maintenance-bg text-maintenance-fg' },
  { value: 'project', label: 'Project', className: 'bg-project-bg text-project-fg' },
  { value: 'note', label: 'Note', className: 'bg-note-bg text-note-fg' },
]

export function categoryInfo(value: Category) {
  return CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[2]
}
