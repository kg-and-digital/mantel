import { ChevronDown, LayoutGrid, Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { CATEGORIES } from '../lib/categories'
import { useSpaces } from '../lib/entries'
import type { EntryFilters } from '../lib/filters'
import type { Category } from '../lib/types'

const SEARCH_DELAY_MS = 300

/** onChange receives only what changed; the page merges it into the latest filters. */
export function FilterBar({ filters, onChange }: { filters: EntryFilters; onChange: (patch: Partial<EntryFilters>) => void }) {
  const spaces = useSpaces()
  const [text, setText] = useState(filters.q ?? '')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function onSearch(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange({ q: value }), SEARCH_DELAY_MS)
  }

  function clearSearch() {
    clearTimeout(timer.current)
    setText('')
    onChange({ q: '' })
  }

  function setCategory(category?: Category) {
    onChange({ category })
  }

  const rooms = spaces.data?.filter((s) => s.type === 'room') ?? []
  const systems = spaces.data?.filter((s) => s.type === 'system') ?? []
  const chip = 'shrink-0 rounded-full border px-3.5 py-1.5 text-sm'
  const on = 'border-ink bg-ink font-semibold text-on-ink'
  const off = 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
  const spaceName = spaces.data?.find((s) => s.id === filters.space)?.name

  return (
    // Phone: search, category chips, space field (in DOM order).
    // Desktop: search and space side by side, chips below.
    <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
      <div className="relative md:col-start-1 md:row-start-1">
        <Search
          size={18}
          strokeWidth={1.5}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
        />
        <input
          type="search"
          value={text}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search titles, notes and contractors"
          aria-label="Search your logbook"
          className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-10 text-[0.9375rem] focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-subtle hover:text-ink"
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>

      {/* Scrolling row: py/-my leave room for focus rings, which overflow would otherwise clip. */}
      <div
        className="-mx-5 -my-1.5 flex gap-2 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] md:col-span-2 md:row-start-2"
        role="group"
        aria-label="Filter by category"
      >
        <button
          type="button"
          aria-pressed={!filters.category}
          onClick={() => setCategory(undefined)}
          className={`${chip} ${!filters.category ? on : off}`}
        >
          All
        </button>
        {CATEGORIES.map((c) => {
          const selected = filters.category === c.value
          return (
            <button
              key={c.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setCategory(selected ? undefined : c.value)}
              className={`${chip} ${selected ? on : off}`}
            >
              {c.label}
            </button>
          )
        })}
      </div>

      {/* A field like the search box, white whatever its value. The real select sits
          invisibly over the label so the device's own picker opens. */}
      <div className="flex h-11 items-center rounded-lg border border-line bg-surface focus-within:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent md:col-start-2 md:row-start-1">
        <label className="relative flex h-full min-w-0 flex-1 items-center gap-2.5 pl-3 pr-3">
          <LayoutGrid size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-subtle" />
          <span className={`min-w-0 flex-1 truncate text-[0.9375rem] ${filters.space ? 'text-ink' : 'text-ink-muted'}`}>
            {spaceName ?? 'Any space'}
          </span>
          {!filters.space && <ChevronDown size={16} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-subtle" />}
          <select
            value={filters.space ?? ''}
            onChange={(e) => onChange({ space: e.target.value || undefined })}
            aria-label="Filter by space"
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            <option value="">Any space</option>
            <optgroup label="Rooms">
              {rooms.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Systems">
              {systems.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        {filters.space && (
          <button
            type="button"
            onClick={() => onChange({ space: undefined })}
            aria-label="Clear space filter"
            className="mr-1.5 rounded-lg p-1.5 text-ink-subtle hover:text-ink"
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
