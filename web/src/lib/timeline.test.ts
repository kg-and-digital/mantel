import { describe, expect, it } from 'vitest'
import { costTotals, groupByMonth } from './timeline'

describe('groupByMonth', () => {
  it('groups consecutive entries by month and keeps their order', () => {
    const items = [
      { id: 'a', entry_date: '2026-10-14 00:00:00.000Z' },
      { id: 'b', entry_date: '2026-10-02 00:00:00.000Z' },
      { id: 'c', entry_date: '2026-08-30 00:00:00.000Z' },
      { id: 'd', entry_date: '2025-08-01 00:00:00.000Z' },
    ]
    const groups = groupByMonth(items)
    expect(groups.map((g) => g.key)).toEqual(['2026-10', '2026-08', '2025-08'])
    expect(groups[0].items.map((i) => i.id)).toEqual(['a', 'b'])
  })

  it('returns nothing for no entries', () => {
    expect(groupByMonth([])).toEqual([])
  })
})

describe('costTotals', () => {
  const entries = [
    { cost: 0.1, entry_date: '2026-03-01 00:00:00.000Z' },
    { cost: 0.2, entry_date: '2026-11-01 00:00:00.000Z' },
    { cost: 450, entry_date: '2025-12-31 00:00:00.000Z' },
    { cost: 0, entry_date: '2026-05-01 00:00:00.000Z' },
  ]

  it('totals all time and the given year without float drift', () => {
    expect(costTotals(entries, 2026)).toEqual({ allTime: 450.3, thisYear: 0.3 })
  })

  it('is zero when nothing has a cost', () => {
    expect(costTotals([], 2026)).toEqual({ allTime: 0, thisYear: 0 })
  })
})
