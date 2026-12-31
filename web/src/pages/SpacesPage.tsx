import { Plus } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { SpaceForm } from '../components/SpaceForm'
import { countLabel } from '../lib/counts'
import { spaceIcon } from '../lib/icons'
import { useSpaces } from '../lib/entries'
import { useSpaceCounts } from '../lib/totals'
import { useToast } from '../lib/toast'
import type { Space } from '../lib/types'

export function SpacesPage() {
  const spaces = useSpaces()
  const counts = useSpaceCounts()
  const label = (id: string) => {
    if (!counts.data) return '\u00a0'
    const c = counts.data.get(id)
    return countLabel(c?.records ?? 0, c?.things ?? 0, c?.measurements ?? 0)
  }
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
          <section className="mt-10">
            <Link
              to="/spaces/whole-house"
              className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 hover:border-line-strong md:p-5"
            >
              <span>
                <h2 className="font-display text-xl leading-tight">Whole house</h2>
                <span className="mt-1 block text-sm text-ink-muted">Anything that isn’t tied to one room or system</span>
              </span>
              <span className="shrink-0 font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle"><Counts text={label('')} /></span>
            </Link>
          </section>
          <SpaceSection title="Rooms" spaces={rooms} label={label} />
          <SpaceSection title="Systems" spaces={systems} label={label} />
        </>
      )}
    </main>
  )
}

function SpaceSection({ title, spaces, label }: { title: string; spaces: Space[]; label: (id: string) => string }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl tracking-tight">{title}</h2>
      {spaces.length === 0 ? (
        <p className="mt-3 text-sm text-ink-subtle">None yet.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {spaces.map((s) => {
            const Icon = spaceIcon(s)
            return (
              <li key={s.id}>
                <Link
                  to={`/spaces/${s.id}`}
                  className="block h-full rounded-xl border border-line bg-surface p-4 hover:border-line-strong md:p-5"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brass-bg text-brass">
                    <Icon size={18} strokeWidth={1.5} aria-hidden />
                  </span>
                  <h3 className="mt-3 font-display text-xl leading-tight">{s.name}</h3>
                  <p className="mt-2 font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
                    <Counts text={label(s.id)} />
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

/** Counts that wrap between parts, never inside one ("2 things" stays together). */
function Counts({ text }: { text: string }) {
  return text.split(' · ').map((part, i) => (
    <Fragment key={part}>
      {i > 0 && ' · '}
      <span className="whitespace-nowrap">{part}</span>
    </Fragment>
  ))
}

