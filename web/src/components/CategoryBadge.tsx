import { categoryInfo } from '../lib/categories'
import type { Category } from '../lib/types'

export function CategoryBadge({ category }: { category: Category }) {
  const { label, className } = categoryInfo(category)
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  )
}
