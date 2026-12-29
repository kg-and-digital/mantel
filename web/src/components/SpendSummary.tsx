import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useSpend } from '../lib/entries'
import type { EntryFilters } from '../lib/filters'
import { formatCost } from '../lib/format'

const STORAGE_KEY = 'mantel.spendOpen'

/** Subtle, collapsible spend bar. Hidden when no costs match. */
export function SpendSummary({ filters }: { filters: EntryFilters }) {
  const spend = useSpend(filters)
  const [open, setOpen] = useState(() => localStorage.getItem(STORAGE_KEY) !== 'false')

  if (!spend.data || spend.data.count === 0) return null
  const { allTime, thisYear } = spend.data

  function toggle() {
    const next = !open
    setOpen(next)
    localStorage.setItem(STORAGE_KEY, String(next))
  }

  return (
    <div className="mt-6 rounded-xl border border-line bg-surface">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left md:px-5"
      >
        <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">Recorded spend</span>
        <ChevronDown
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className={`text-ink-subtle transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <dl className="grid grid-cols-2 gap-4 border-t border-line px-4 py-3 md:px-5">
          <div>
            <dt className="text-sm text-ink-muted">This year</dt>
            <dd className="mt-0.5 font-mono text-lg tabular-nums">{formatCost(thisYear)}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">All time</dt>
            <dd className="mt-0.5 font-mono text-lg tabular-nums">{formatCost(allTime)}</dd>
          </div>
        </dl>
      )}
    </div>
  )
}
