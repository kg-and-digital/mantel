import { pb } from './pb'
import type { Category } from './types'

/** Space filter value for records with no space ("Whole house"). */
export const WHOLE_HOUSE = 'whole-house'

export interface EntryFilters {
  q?: string
  category?: Category
  space?: string
  contact?: string
}

/** PocketBase filter for the timeline. Values are bound, never concatenated. */
export function entryFilter({ q, category, space, contact }: EntryFilters) {
  const parts: string[] = []
  const params: Record<string, string> = {}
  const term = q?.trim()
  if (term) {
    parts.push('(title ~ {:q} || notes ~ {:q} || contact.business_name ~ {:q} || contact.contact_name ~ {:q})')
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
  if (contact) {
    parts.push('contact = {:contact}')
    params.contact = contact
  }
  return parts.length ? pb.filter(parts.join(' && '), params) : ''
}
