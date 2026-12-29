import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { SpaceForm } from '../components/SpaceForm'
import { useSpaceCounts, useSpaces } from '../lib/entries'
import { useToast } from '../lib/toast'
import type { Space } from '../lib/types'

export function SpacesPage() {
  const spaces = useSpaces()
  const counts = useSpaceCounts()
  const toast = useToast()
  const [adding, setAdding] = useState(false)

  const rooms = spaces.data?.filter((s) => s.type === 'room') ?? []
  const systems = spaces.data?.filter((s) => s.type === 'system') ?? []

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">Spaces</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">Records grouped by room and system.</p>
        </div>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            Add space
          </button>
        )}
      </div>

      {adding && (
        <div className="mt-6">
          <SpaceForm
            onDone={(saved) => {
              setAdding(false)
              if (saved) toast(`${saved.name} added to your spaces`)
            }}
          />
        </div>
      )}

      {spaces.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {spaces.isError && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't open your spaces just now. Try refreshing in a moment.</p>
      )}

      {spaces.isSuccess && (
        <>
          <SpaceSection title="Rooms" spaces={rooms} counts={counts.data} />
          <SpaceSection title="Systems" spaces={systems} counts={counts.data} />
        </>
      )}
    </main>
  )
}

function SpaceSection({ title, spaces, counts }: { title: string; spaces: Space[]; counts?: Map<string, number> }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      {spaces.length === 0 ? (
        <p className="mt-3 text-sm text-ink-subtle">None yet.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {spaces.map((s) => {
            const n = counts?.get(s.id) ?? 0
            return (
              <li key={s.id}>
                <Link
                  to={`/spaces/${s.id}`}
                  className="block h-full rounded-xl border border-line bg-surface p-4 hover:border-stone-300 md:p-5"
                >
                  <h3 className="font-semibold">{s.name}</h3>
                  <p className="mt-2 font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
                    {counts ? (n === 0 ? 'No records yet' : `${n} ${n === 1 ? 'record' : 'records'}`) : ' '}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
