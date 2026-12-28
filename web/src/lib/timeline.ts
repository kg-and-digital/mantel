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
