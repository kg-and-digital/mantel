import { useQuery } from '@tanstack/react-query'
import { pb } from './pb'
import { WHOLE_HOUSE, entryFilter, type EntryFilters } from './filters'
import { costTotals } from './timeline'
import type { Category, Entry } from './types'

// Counts and spend come from SQL views (pocketbase/pb_migrations/1798540000_count_views.js),
// so the app downloads a row per space or per year rather than every record.
// Every save or delete of a record or thing invalidates ['totals'].

export interface SpaceCount {
  space: string // '' = whole house
  records: number
  things: number
  measurements: number
}

/** Records, things and measurements per space id ('' = whole house). */
export function useSpaceCounts() {
  return useQuery({
    queryKey: ['totals', 'spaces'],
    queryFn: async () => {
      const rows = await pb.collection('space_counts').getFullList<SpaceCount>({ fields: 'space,records,things,measurements' })
      return new Map(rows.map((r) => [r.space, r]))
    },
  })
}

export interface SpendRow {
  year: number
  pence: number
  costed: number
}

/** All-time and this-year spend from per-year rows, in pounds; count = records with a cost. */
export function spendFromRows(rows: SpendRow[], year: number) {
  let allTime = 0
  let thisYear = 0
  let count = 0
  for (const r of rows) {
    allTime += r.pence
    count += r.costed
    if (Number(r.year) === year) thisYear += r.pence
  }
  return { count, allTime: allTime / 100, thisYear: thisYear / 100 }
}

/** Spend for the timeline's current filters. */
export function useSpend(filters: EntryFilters = {}) {
  return useQuery({
    queryKey: ['totals', 'spend', filters],
    queryFn: async () => {
      const year = new Date().getFullYear()
      // Free-text search and contacts aren't pre-grouped: add up the matching records, as these already narrow them.
      if (filters.q?.trim() || filters.contact) {
        const rows = await pb.collection('entries').getFullList<Pick<Entry, 'cost' | 'entry_date'>>({
          fields: 'cost,entry_date',
          filter: `(${entryFilter(filters)}) && cost > 0`,
        })
        return { count: rows.length, ...costTotals(rows, year) }
      }
      const rows = await pb.collection('spend_totals').getFullList<SpendRow>({
        fields: 'year,pence,costed',
        filter: spendFilter(filters),
      })
      return spendFromRows(rows, year)
    },
  })
}

/** Filter for the spend_totals view: category and space only. */
export function spendFilter({ category, space }: { category?: Category; space?: string }) {
  const parts: string[] = []
  const params: Record<string, string> = {}
  if (category) {
    parts.push('category = {:category}')
    params.category = category
  }
  if (space === WHOLE_HOUSE) parts.push('space = ""')
  else if (space) {
    parts.push('space = {:space}')
    params.space = space
  }
  return parts.length ? pb.filter(parts.join(' && '), params) : ''
}
