import { ArrowLeft, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { SpaceForm } from '../components/SpaceForm'
import { SpendSummary } from '../components/SpendSummary'
import { TimelineList } from '../components/TimelineList'
import { useSpaces } from '../lib/entries'
import { useToast } from '../lib/toast'

export function SpaceDetailPage() {
  const { id = '' } = useParams()
  const spaces = useSpaces()
  const toast = useToast()
  const [editing, setEditing] = useState(false)

  const space = spaces.data?.find((s) => s.id === id)

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <Link to="/spaces" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        Spaces
      </Link>

      {spaces.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {spaces.isSuccess && !space && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't find this space. Check the link, or open it from Spaces.</p>
      )}

      {space && (
        <>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{space.type}</p>
              <h1 className="mt-1 font-display text-3xl leading-tight tracking-tight md:text-4xl">{space.name}</h1>
            </div>
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
              >
                <Pencil size={16} strokeWidth={1.5} aria-hidden />
                Rename
              </button>
            )}
          </div>

          {editing && (
            <div className="mt-6">
              <SpaceForm
                space={space}
                onDone={(saved) => {
                  setEditing(false)
                  if (saved) toast(`Renamed to ${saved.name}`)
                }}
              />
            </div>
          )}

          <SpendSummary filters={{ space: space.id }} />
          <TimelineList
            filters={{ space: space.id }}
            empty={
              <div className="rounded-xl border border-line bg-surface p-5 md:p-8">
                <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
                  Nothing filed to {space.name} yet. Records you log here will gather in this space.
                </p>
                <Link
                  to={`/entries/new?space=${space.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
                >
                  <Plus size={16} strokeWidth={1.5} aria-hidden />
                  Log work in {space.name}
                </Link>
              </div>
            }
          />
        </>
      )}
    </main>
  )
}
