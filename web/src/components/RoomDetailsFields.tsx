import type { ReactNode } from 'react'
import { feetAndInches, parseMetres, roomDetails, roomSummary, type RoomDraft } from '../lib/rooms'

const inputClass =
  'w-full rounded-lg border border-line bg-surface py-2.5 pl-3 pr-8 font-mono text-sm tabular-nums focus:border-accent focus:outline-none'

/** A room's length, width and ceiling height in metres, with feet shown alongside. */
export function RoomDetailsFields(props: {
  id: string
  title?: ReactNode
  value: RoomDraft
  onChange: (value: RoomDraft) => void
  error?: { field: string; message: string }
}) {
  const { id, value, error } = props
  const set = (patch: Partial<RoomDraft>) => props.onChange({ ...value, ...patch })
  const result = roomDetails(value)
  const summary = 'details' in result && result.details ? roomSummary(result.details) : ''

  const size = (key: 'length' | 'width' | 'height', label: string) => {
    const metres = parseMetres(value[key])
    return (
      <div className="min-w-0">
        <label htmlFor={`${id}-${key}`} className="block text-sm font-medium">
          {label}
        </label>
        <div className="relative mt-1.5">
          <input
            id={`${id}-${key}`}
            inputMode="decimal"
            maxLength={6}
            value={value[key]}
            onChange={(e) => set({ [key]: e.target.value })}
            aria-invalid={error?.field === key}
            aria-describedby={error ? `${id}-error` : undefined}
            className={inputClass}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-ink-subtle">
            m
          </span>
        </div>
        <p className="mt-1 h-5 font-mono text-xs tabular-nums text-ink-subtle" aria-hidden>
          {metres && !Number.isNaN(metres) ? feetAndInches(metres) : ''}
        </p>
      </div>
    )
  }

  return (
    <div>
      {props.title}
      <div className={`${props.title ? 'mt-3 ' : ''}grid grid-cols-3 gap-3`}>
        {size('length', 'Length')}
        {size('width', 'Width')}
        {size('height', 'Ceiling')}
      </div>
      <div>
        {error && (
          <p id={`${id}-error`} className="mt-1 text-sm text-alteration-fg">
            {error.message}
          </p>
        )}
        {summary && !error && (
          <p className="mt-1 font-mono text-sm tabular-nums text-ink-muted" aria-live="polite">
            {summary}
          </p>
        )}
      </div>
    </div>
  )
}
