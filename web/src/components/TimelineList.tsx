import type { ReactNode } from 'react'
import type { EntryFilters } from '../lib/filters'
import { useTimeline } from '../lib/entries'
import { formatMonth } from '../lib/format'
import { groupByMonth } from '../lib/timeline'
import { EntryCard } from './EntryCard'

/** Month-grouped entries on a rail, with "show older" paging. */
const DOT: Record<string, string> = {
  maintenance: 'bg-maintenance-fg',
  project: 'bg-project-fg',
  note: 'bg-note-fg',
}

export function TimelineList({ filters, empty }: { filters: EntryFilters; empty: ReactNode }) {
  const timeline = useTimeline(filters)
  const entries = timeline.data?.pages.flatMap((p) => p.items) ?? []
  const groups = groupByMonth(entries)
  const newestId = entries[0]?.id

  if (timeline.isPending) return <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>
  if (timeline.isError) {
    return (
      <p className="mt-10 text-sm text-ink-muted">We couldn't open your logbook just now. Try refreshing in a moment.</p>
    )
  }
  if (entries.length === 0) return <div className="mt-10">{empty}</div>

  return (
    <>
      {groups.map((group) => (
        <section key={group.key} className="mt-10" aria-labelledby={`month-${group.key}`}>
          <h2 id={`month-${group.key}`} className="font-display text-2xl tracking-tight">
            {formatMonth(group.key)}
          </h2>
          {/* Timeline rail: 1px line with a dot per entry */}
          <ol className="mt-4 ml-1 space-y-4 border-l border-line">
            {group.items.map((entry) => (
              <li key={entry.id} className="group relative pl-6">
                <span
                  aria-hidden
                  // Dots take their category's colour, so the rail reads as a history at a glance;
                  // the newest (and a hovered one) is Terracotta.
                  className={`absolute -left-[4.5px] top-6 size-2 rounded-full ${
                    entry.id === newestId ? 'bg-accent' : `${DOT[entry.category] ?? 'bg-line-strong'} group-hover:bg-accent`
                  }`}
                />
                <EntryCard entry={entry} />
              </li>
            ))}
          </ol>
        </section>
      ))}

      {timeline.hasNextPage && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => timeline.fetchNextPage()}
            disabled={timeline.isFetchingNextPage}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm text-ink-muted hover:bg-surface-muted"
          >
            {timeline.isFetchingNextPage ? 'Opening older records...' : 'Show older records'}
          </button>
        </div>
      )}
    </>
  )
}
