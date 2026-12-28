import { describe, expect, it } from 'vitest'
import { groupByMonth } from './timeline'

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
