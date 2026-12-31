import { ArrowLeft, ChevronRight, Pencil, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { SpaceForm } from '../components/SpaceForm'
import { SpendSummary } from '../components/SpendSummary'
import { TimelineList } from '../components/TimelineList'
import { useSpaces } from '../lib/entries'
import { WHOLE_HOUSE } from '../lib/filters'
import { THING_ICONS } from '../lib/icons'
import { useItems } from '../lib/items'
import { roomSummary } from '../lib/rooms'
import { HERE_KINDS, itemSummary } from '../lib/things'
import { useToast } from '../lib/toast'

/** /spaces/:id (or /spaces/whole-house): What's here, Measurements and History tabs. */
export function SpaceDetailPage() {
  const { id = '' } = useParams()
  const spaces = useSpaces()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [params, setParams] = useSearchParams()

  const whole = id === WHOLE_HOUSE
  const space = spaces.data?.find((s) => s.id === id)
  const name = whole ? 'Whole house' : space?.name
  // Measurements are for rooms only, so systems and the whole house have two tabs.
  const tabs = space?.type === 'room' ? TABS : TABS.filter(([value]) => value !== 'measurements')
  const tab = tabs.find(([value]) => value === params.get('tab'))?.[0] ?? 'here'
  const logHere = whole ? '/entries/new' : `/entries/new?space=${id}`

  function showTab(next: Tab) {
    setParams(next === 'here' ? {} : { tab: next }, { replace: true })
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <Link to="/spaces" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        Spaces
      </Link>

      {!whole && spaces.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {!whole && spaces.isSuccess && !space && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't find this space. Check the link, or open it from Spaces.</p>
      )}

      {name && (
        <>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{whole ? 'House' : space?.type}</p>
              <h1 className="mt-1 font-display text-3xl leading-tight tracking-tight md:text-4xl">{name}</h1>
              {space?.type === 'room' && roomSummary(space) && (
                <p className="mt-2 font-mono text-sm tabular-nums text-ink-muted">{roomSummary(space)}</p>
              )}
            </div>
            {space && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
              >
                <Pencil size={16} strokeWidth={1.5} aria-hidden />
                {space.type === 'room' ? 'Edit room' : 'Rename'}
              </button>
            )}
          </div>

          {space && editing && (
            <div className="mt-6">
              <SpaceForm
                space={space}
                onDone={(saved) => {
                  setEditing(false)
                  if (saved) toast(saved.name === space.name ? 'Changes saved' : `Renamed to ${saved.name}`)
                }}
              />
            </div>
          )}

          <div
            role="tablist"
            aria-label={`${name} views`}
            className={`mt-6 grid rounded-xl border border-line bg-surface-muted p-1 ${tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
          >
            {tabs.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => showTab(value)}
                className={`h-10 rounded-lg text-sm ${
                  tab === value ? 'bg-surface font-semibold text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'here' && <WhatsHere space={whole ? '' : id} name={name} logHere={logHere} />}
          {tab === 'measurements' && <Measurements space={id} name={name} />}
          {tab === 'history' && (
            <>
              <SpendSummary filters={{ space: id }} />
              <TimelineList
                filters={{ space: id }}
                empty={
                  <div className="rounded-xl border border-line bg-surface p-5 md:p-8">
                    <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
                      Nothing filed to {name} yet. Records you log here will gather in this space.
                    </p>
                    <Link
                      to={logHere}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
                    >
                      <Plus size={16} strokeWidth={1.5} aria-hidden />
                      Log work in {name}
                    </Link>
                  </div>
                }
              />
            </>
          )}
        </>
      )}
    </main>
  )
}

const TABS = [
  ['here', 'What’s here'],
  ['measurements', 'Measurements'],
  ['history', 'History'],
] as const
type Tab = (typeof TABS)[number][0]

/** Things in this space (but not measurements), grouped by kind. */
function WhatsHere({ space, name, logHere }: { space: string; name: string; logHere: string }) {
  const items = useItems(space)
  const add = (
    <Link
      to={logHere}
      className="mt-8 flex h-11 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong text-sm font-medium text-ink-muted hover:text-ink"
    >
      <Plus size={16} strokeWidth={1.5} aria-hidden />
      Add something to {name}
    </Link>
  )

  if (items.isPending) return <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>
  if (items.isError) {
    return <p className="mt-10 text-sm text-ink-muted">We couldn't open this just now. Try refreshing in a moment.</p>
  }
  const things = items.data.filter((i) => i.kind !== 'measurement')
  if (things.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-line bg-surface p-5 md:p-8">
        <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
          Nothing recorded in {name} yet. Add its appliances, paint colours or documents so they’re easy to find.
        </p>
        <Link
          to={logHere}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          Add something to {name}
        </Link>
      </div>
    )
  }

  return (
    <>
      {HERE_KINDS.map((k) => {
        const group = things.filter((i) => i.kind === k.kind)
        if (group.length === 0) return null
        const Icon = THING_ICONS[k.kind]
        return (
          <section key={k.kind} className="mt-8" aria-labelledby={`kind-${k.kind}`}>
            <h2 id={`kind-${k.kind}`} className="font-display text-2xl tracking-tight">
              {k.plural}
            </h2>
            <ul className="mt-3 space-y-3">
              {group.map((item) => {
                const summary = itemSummary(item)
                return (
                  <li key={item.id}>
                    <Link
                      to={`/things/${item.id}`}
                      className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-line-strong md:p-5"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-surface-muted text-ink-subtle">
                        <Icon size={20} strokeWidth={1.5} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{item.name}</span>
                        {summary && <span className="mt-0.5 line-clamp-2 block text-sm text-ink-muted">{summary}</span>}
                      </span>
                      <ChevronRight size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-subtle" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {add}
    </>
  )
}

/** Measurements in this space, by name, with a search: this list grows long. */
function Measurements({ space, name }: { space: string; name: string }) {
  const items = useItems(space)
  const [query, setQuery] = useState('')
  const addTo = `/things/new?kind=measurement&space=${space}`
  const add = (
    <Link
      to={addTo}
      className="mt-8 flex h-11 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong text-sm font-medium text-ink-muted hover:text-ink"
    >
      <Plus size={16} strokeWidth={1.5} aria-hidden />
      Add a measurement
    </Link>
  )

  if (items.isPending) return <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>
  if (items.isError) {
    return <p className="mt-10 text-sm text-ink-muted">We couldn't open this just now. Try refreshing in a moment.</p>
  }
  const measurements = items.data.filter((i) => i.kind === 'measurement')
  if (measurements.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-line bg-surface p-5 md:p-8">
        <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
          No measurements for {name} yet. Note down alcoves, windows and walls once, and have them to hand in the shop.
        </p>
        <Link
          to={addTo}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          Add a measurement
        </Link>
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const shown = q ? measurements.filter((m) => `${m.name} ${m.notes}`.toLowerCase().includes(q)) : measurements

  return (
    <>
      <div className="relative mt-8">
        <Search
          size={18}
          strokeWidth={1.5}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
        />
        <input
          type="search"
          aria-label={`Search measurements in ${name}`}
          placeholder="Search measurements"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-3 text-[0.9375rem] focus:border-accent focus:outline-none"
        />
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">No measurements match “{query.trim()}”.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
          {shown.map((m) => (
            <li key={m.id}>
              <Link to={`/things/${m.id}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-muted md:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{m.name}</span>
                  <span className="mt-0.5 block font-mono text-sm tabular-nums text-ink-muted">{itemSummary(m)}</span>
                </span>
                <ChevronRight size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {add}
    </>
  )
}
