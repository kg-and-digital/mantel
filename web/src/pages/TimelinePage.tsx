import { useSearchParams } from 'react-router'
import { FilterBar } from '../components/FilterBar'
import { SpendSummary } from '../components/SpendSummary'
import { TimelineList } from '../components/TimelineList'
import type { EntryFilters } from '../lib/filters'
import { useHouse } from '../lib/house'
import type { Category } from '../lib/types'

export function TimelinePage() {
  const house = useHouse()
  const [params, setParams] = useSearchParams()

  // Filters live in the URL so Back and refresh keep them.
  const filters: EntryFilters = {
    q: params.get('q') ?? undefined,
    category: (params.get('category') as Category | null) ?? undefined,
    space: params.get('space') ?? undefined,
  }
  const filtering = !!(filters.q?.trim() || filters.category || filters.space)

  // Merge into the live URL. React Router's updater argument is this render's
  // params, so quick successive changes (All, then a space) could otherwise
  // resurrect an old filter.
  function updateFilters(patch: Partial<EntryFilters>) {
    setParams(
      () => {
        const next = new URLSearchParams(window.location.search)
        for (const [key, value] of Object.entries(patch)) {
          const v = value?.trim()
          if (v) next.set(key, v)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }


  const empty = !filtering ? (
    <div className="rounded-xl border border-line bg-surface p-5 md:p-8">
      <p className="font-display text-2xl italic leading-tight">Your house record starts here.</p>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
        Log a repair, paint shade, or manual whenever you're ready.
      </p>
    </div>
  ) : filters.q?.trim() ? (
    <p className="text-[0.9375rem] text-ink-muted">
      Nothing matched ‘{filters.q.trim()}’ in your logbook. Try another room or keyword.
    </p>
  ) : (
    <p className="text-[0.9375rem] text-ink-muted">No records match these filters. Try another category or space.</p>
  )

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">{house.data?.name ?? ' '}</h1>
      <FilterBar filters={filters} onChange={updateFilters} />
      <SpendSummary filters={filters} />
      <TimelineList filters={filters} empty={empty} />
    </main>
  )
}
