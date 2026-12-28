import { useHouse } from '../lib/house'
import { useTimeline } from '../lib/entries'
import { formatMonth } from '../lib/format'
import { groupByMonth } from '../lib/timeline'
import { EntryCard } from '../components/EntryCard'

export function TimelinePage() {
  const house = useHouse()
  const timeline = useTimeline()

  const entries = timeline.data?.pages.flatMap((p) => p.items) ?? []
  const groups = groupByMonth(entries)
  const newestId = entries[0]?.id

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
        {house.data?.name ?? ' '}
      </h1>

      {(timeline.isPending || house.isPending) && (
        <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>
      )}
      {(timeline.isError || house.isError) && (
        <p className="mt-10 text-sm text-ink-muted">
          We couldn't open your logbook just now. Try refreshing in a moment.
        </p>
      )}

      {timeline.isSuccess && entries.length === 0 && (
        <div className="mt-10 rounded-xl border border-line bg-surface p-5 md:p-8">
          <p className="font-display text-2xl italic leading-tight">Your house record starts here.</p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
            Log a repair, paint shade, or manual whenever you're ready.
          </p>
        </div>
      )}

      {groups.map((group) => (
        <section key={group.key} className="mt-10" aria-labelledby={`month-${group.key}`}>
          <h2 id={`month-${group.key}`} className="text-lg font-semibold">
            {formatMonth(group.key)}
          </h2>
          {/* Timeline rail: 1px line with a dot per entry */}
          <ol className="mt-4 ml-1 space-y-4 border-l border-line">
            {group.items.map((entry) => (
              <li key={entry.id} className="group relative pl-6">
                <span
                  aria-hidden
                  className={`absolute -left-[4.5px] top-6 size-2 rounded-full ${
                    entry.id === newestId ? 'bg-accent' : 'bg-stone-300 group-hover:bg-accent'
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
    </main>
  )
}
