import { Search, X } from 'lucide-react'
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

  return (
    <div className="mt-6 space-y-3">
      <div className="relative">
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
          className="w-full rounded-lg border border-line bg-surface py-2.5 pl-10 pr-10 text-[0.9375rem] focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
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

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by category">
        <button
          type="button"
          aria-pressed={!filters.category}
          onClick={() => setCategory(undefined)}
          className={`${chip} ${!filters.category ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-surface-muted text-ink-muted hover:text-ink'}`}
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
              className={`${chip} ${selected ? `${c.className} border-transparent font-semibold` : 'border-line bg-surface-muted text-ink-muted hover:text-ink'}`}
            >
              {c.label}
            </button>
          )
        })}
        <select
          value={filters.space ?? ''}
          onChange={(e) => onChange({ space: e.target.value || undefined })}
          aria-label="Filter by space"
          className={`${chip} appearance-none pr-3.5 ${filters.space ? 'border-ink bg-surface font-semibold text-ink' : 'border-line bg-surface-muted text-ink-muted'}`}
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
      </div>
    </div>
  )
}
