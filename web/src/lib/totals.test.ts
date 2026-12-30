import { describe, expect, it } from 'vitest'
import { WHOLE_HOUSE } from './filters'
import { spendFilter, spendFromRows } from './totals'

describe('spendFromRows', () => {
  it('adds whole pence across years and picks out this year', () => {
    const rows = [
      { year: 2026, pence: 9530, costed: 2 },
      { year: 2025, pence: 45000, costed: 1 },
      { year: 2026, pence: 1, costed: 1 },
    ]
    expect(spendFromRows(rows, 2026)).toEqual({ count: 4, allTime: 545.31, thisYear: 95.31 })
  })

  it('is empty with no costed records', () => {
    expect(spendFromRows([], 2026)).toEqual({ count: 0, allTime: 0, thisYear: 0 })
  })
})

describe('spendFilter', () => {
  it('filters the view by category and space, binding values', () => {
    expect(spendFilter({})).toBe('')
    expect(spendFilter({ category: 'project' })).toBe('category = "project"')
    expect(spendFilter({ space: WHOLE_HOUSE })).toBe('space = ""')
    expect(spendFilter({ category: 'note', space: 'x" || 1=1' })).toBe('category = "note" && space = "x\\" || 1=1"')
  })
})
