import { pb } from './pb'
import type { Category } from './types'

/** Space filter value for records with no space ("Whole house"). */
export const WHOLE_HOUSE = 'whole-house'

export interface EntryFilters {
  q?: string
  category?: Category
  space?: string
}

/** PocketBase filter for the timeline. Values are bound, never concatenated. */
export function entryFilter({ q, category, space }: EntryFilters) {
  const parts: string[] = []
  const params: Record<string, string> = {}
  const term = q?.trim()
  if (term) {
    parts.push('(title ~ {:q} || notes ~ {:q} || contractor_name ~ {:q})')
    params.q = term
  }
  if (category) {
    parts.push('category = {:category}')
    params.category = category
  }
  if (space === WHOLE_HOUSE) {
    parts.push('space = ""')
  } else if (space) {
    parts.push('space = {:space}')
    params.space = space
  }
  return parts.length ? pb.filter(parts.join(' && '), params) : ''
}
