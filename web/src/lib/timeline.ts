export interface MonthGroup<T> {
  key: string // "2026-10"
  items: T[]
}

/** Group date-sorted items into consecutive month buckets, preserving order. */
export function groupByMonth<T extends { entry_date: string }>(items: T[]): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = []
  for (const item of items) {
    const key = item.entry_date.slice(0, 7)
    const last = groups.at(-1)
    if (last?.key === key) last.items.push(item)
    else groups.push({ key, items: [item] })
  }
  return groups
}

/** Spend totals from entries with a logged cost. Summed in pence to avoid float drift. */
export function costTotals(entries: { cost: number; entry_date: string }[], year: number) {
  let allTime = 0
  let thisYear = 0
  for (const { cost, entry_date } of entries) {
    if (!(cost > 0)) continue
    const pence = Math.round(cost * 100)
    allTime += pence
    if (entry_date.startsWith(`${year}-`)) thisYear += pence
  }
  return { allTime: allTime / 100, thisYear: thisYear / 100 }
}
