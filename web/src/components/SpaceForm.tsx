import { useState, type FormEvent } from 'react'
import { RoomDetailsFields } from './RoomDetailsFields'
import { useSaveSpace } from '../lib/entries'
import { useHouse } from '../lib/house'
import { roomDetails, roomDraft } from '../lib/rooms'
import type { Space, SpaceType } from '../lib/types'

/** Inline form to add a space, or edit one: its name, and for rooms the floor and size. */
export function SpaceForm({ space, onDone }: { space?: Space; onDone: (saved?: Space) => void }) {
  const house = useHouse()
  const save = useSaveSpace()
  const [name, setName] = useState(space?.name ?? '')
  const [type, setType] = useState<SpaceType>(space?.type ?? 'room')
  const [error, setError] = useState<string | null>(null)
  const [room, setRoom] = useState(roomDraft(space))
  const [roomError, setRoomError] = useState<{ field: string; message: string } | undefined>()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Give this space a name, like Loft or Garden.')
      return
    }
    const details = roomDetails(room)
    if ('error' in details && details.error) {
      setRoomError({ field: details.field, message: details.error })
      return
    }
    setRoomError(undefined)
    if (!house.data) return
    try {
      const saved = await save.mutateAsync({
        id: space?.id,
        house: house.data.id,
        name: name.trim(),
        type,
        ...(type === 'room' && 'details' in details ? details.details : {}),
      })
      onDone(saved)
    } catch {
      setError("We couldn't save this space just now. Try again in a moment.")
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <label htmlFor="space-name" className="block text-sm font-medium">
        Name
      </label>
      <input
        id="space-name"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        placeholder="e.g. Loft, Garden, Solar panels"
        className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none"
      />
      {!space && (
      <fieldset className="mt-4">
        <legend className="block text-sm font-medium">Kind</legend>
        <div className="mt-2 flex gap-2" role="radiogroup">
          {(['room', 'system'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                type === t ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-surface-muted text-ink-muted'
              }`}
            >
              {t === 'room' ? 'Room' : 'System'}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-muted">This can't be changed later.</p>
      </fieldset>
      )}
      {type === 'room' && (
        <div className="mt-5">
          <RoomDetailsFields id="space-room" value={room} onChange={setRoom} error={roomError} />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-alteration-fg">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-3">
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-lg bg-button px-4 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
        >
          {save.isPending ? 'Saving...' : space ? 'Save changes' : 'Add space'}
        </button>
        <button type="button" onClick={() => onDone()} className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted">
          Cancel
        </button>
      </div>
    </form>
  )
}
