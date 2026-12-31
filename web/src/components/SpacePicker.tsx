import type { ReactNode } from 'react'
import { useSpaces } from '../lib/entries'
import type { Space } from '../lib/types'

const chip = 'rounded-full border px-3.5 py-1.5 text-sm'
const on = 'border-ink bg-ink font-semibold text-on-ink'
const off = 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'

/**
 * Space chips grouped as Rooms and Systems. '' means the whole house.
 * With roomsOnly (measurements), only rooms are offered and one must be chosen.
 */
export function SpacePicker({
  value,
  onChange,
  roomsOnly = false,
  error,
}: {
  value: string
  onChange: (spaceId: string) => void
  roomsOnly?: boolean
  error?: string
}) {
  const spaces = useSpaces()
  const rooms = spaces.data?.filter((s) => s.type === 'room') ?? []
  const systems = spaces.data?.filter((s) => s.type === 'system') ?? []

  function option(id: string, label: string) {
    const selected = value === id
    return (
      <button
        key={id || 'house'}
        type="button"
        role="radio"
        aria-checked={selected}
        // Tapping the chosen space again goes back to the whole house (when that's allowed).
        onClick={() => onChange(selected && !roomsOnly ? '' : id)}
        className={`${chip} ${selected ? on : off}`}
      >
        {label}
      </button>
    )
  }

  return (
    <div role="radiogroup" aria-labelledby="space-label" aria-describedby={error ? 'space-error' : undefined}>
      <p id="space-label" className="block text-sm font-medium">
        {roomsOnly ? 'Room' : 'Space or system'}
      </p>
      {roomsOnly ? (
        <div className="mt-2 flex flex-wrap gap-2">{rooms.map((s) => option(s.id, s.name))}</div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">{option('', 'Whole house')}</div>
      )}
      {spaces.isPending && <p className="mt-3 text-sm text-ink-subtle">Opening your spaces...</p>}
      {!roomsOnly && (
        <>
          <Group label="Rooms" spaces={rooms} option={option} />
          <Group label="Systems" spaces={systems} option={option} />
        </>
      )}
      {error && (
        <p id="space-error" className="mt-1.5 text-sm text-alteration-fg">
          {error}
        </p>
      )}
    </div>
  )
}

function Group(props: { label: string; spaces: Space[]; option: (id: string, label: string) => ReactNode }) {
  if (props.spaces.length === 0) return null
  return (
    <div className="mt-3">
      <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{props.label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">{props.spaces.map((s) => props.option(s.id, s.name))}</div>
    </div>
  )
}
