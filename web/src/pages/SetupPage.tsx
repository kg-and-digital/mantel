import { useQueryClient } from '@tanstack/react-query'
import { LogOut, Minus, Plus } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { HomeDetailsFields } from '../components/HomeDetailsFields'
import { RoomDetailsFields } from '../components/RoomDetailsFields'
import { useLogOut } from '../lib/auth'
import { pb } from '../lib/pb'
import { homeDetails, homeDraft, type HomeDraft } from '../lib/home'
import { useHouse } from '../lib/house'
import { EMPTY_ROOM, ROOM_GROUPS, SYSTEM_SUGGESTIONS, roomDetails, roomNames, type RoomDraft } from '../lib/rooms'
import { useToast } from '../lib/toast'
import type { House, Space } from '../lib/types'

const STEPS = ['home', 'rooms', 'systems', 'details'] as const
type Step = (typeof STEPS)[number]

/**
 * /setup: first-run setup (foundations/home-setup-spec.md). Your home, its rooms, its systems, then
 * optional room details. Nothing is saved until Finish; leaving part-way starts again next time.
 */
export function SetupPage() {
  const house = useHouse()
  if (house.isPending) return <p className="px-5 pt-12 text-sm text-ink-subtle">Opening your logbook...</p>
  if (house.isError) {
    return <p className="px-5 pt-12 text-sm text-ink-muted">We couldn't open your home just now. Try refreshing in a moment.</p>
  }
  if (house.data.setup_complete) return <Navigate to="/" replace />
  return <Setup house={house.data} />
}

function Setup({ house }: { house: House }) {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const logOut = useLogOut()
  const [step, setStep] = useState<Step>('home')
  const [home, setHome] = useState<HomeDraft>(homeDraft(house))
  const [picked, setPicked] = useState<string[]>([])
  const [bedrooms, setBedrooms] = useState(0)
  const [bathrooms, setBathrooms] = useState(0)
  const [customRooms, setCustomRooms] = useState<string[]>([])
  const [systems, setSystems] = useState<string[]>([])
  const [details, setDetails] = useState<Record<string, RoomDraft>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [roomError, setRoomError] = useState<{ room: string; field: string; message: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const rooms = roomNames(picked, bedrooms, bathrooms, customRooms)
  const index = STEPS.indexOf(step)

  function go(next: Step) {
    setErrors({})
    setStep(next)
    window.scrollTo(0, 0)
  }

  async function finish(withDetails: boolean) {
    setRoomError(null)
    const sizes: Record<string, ReturnType<typeof roomDetails>> = {}
    if (withDetails) {
      for (const room of rooms) {
        const result = roomDetails(details[room] ?? EMPTY_ROOM)
        if ('error' in result && result.error) {
          setRoomError({ room, field: result.field, message: result.error })
          return
        }
        sizes[room] = result
      }
    }
    const result = homeDetails(home)
    if (!('details' in result) || !result.details) return go('home')

    setSaving(true)
    try {
      // Safe to retry: spaces that already exist (from an earlier attempt) are updated, not duplicated.
      const existing = await pb.collection('spaces').getFullList<Space>()
      const byName = new Map(existing.map((s) => [s.name.toLowerCase(), s]))
      for (const room of rooms) {
        const size = sizes[room]
        const data = { house: house.id, name: room, type: 'room', ...(size && 'details' in size ? size.details : {}) }
        const found = byName.get(room.toLowerCase())
        if (found) await pb.collection('spaces').update(found.id, data)
        else await pb.collection('spaces').create(data)
      }
      for (const system of systems) {
        if (!byName.has(system.toLowerCase())) {
          await pb.collection('spaces').create({ house: house.id, name: system, type: 'system' })
        }
      }
      const saved = await pb.collection('houses').update<House>(house.id, {
        ...result.details,
        year_built: result.details.year_built ?? 0,
        setup_complete: true,
      })
      queryClient.setQueryData(['house'], saved)
      await queryClient.invalidateQueries({ queryKey: ['spaces'] })
      toast(`Welcome to ${saved.name}`)
      navigate('/', { replace: true })
    } catch {
      setSaving(false)
      setErrors({ form: "We couldn't save your home just now. Everything you entered is still here, so try again in a moment." })
    }
  }

  function onContinue(e: FormEvent) {
    e.preventDefault()
    if (step === 'home') {
      const result = homeDetails(home)
      if ('errors' in result && result.errors) return setErrors(result.errors)
      return go('rooms')
    }
    if (step === 'rooms') {
      if (rooms.length === 0) return setErrors({ rooms: 'Add at least one room. You can add more later.' })
      return go('systems')
    }
    if (step === 'systems') return go('details')
    void finish(true)
  }

  const toggle = (list: string[], set: (l: string[]) => void, name: string) =>
    set(list.includes(name) ? list.filter((n) => n !== name) : [...list, name])

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 pt-6">
        <span className="font-display text-2xl">Mantel</span>
        <button
          type="button"
          onClick={logOut}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
        >
          <LogOut size={16} strokeWidth={1.5} aria-hidden />
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-xl px-5 pb-16 pt-8">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
          Step {index + 1} of {STEPS.length}
        </p>

        <form onSubmit={onContinue} noValidate>
          {step === 'home' && (
            <Section title="Set up your home" intro="A few details to start your logbook. Only the name is needed now.">
              <HomeDetailsFields value={home} onChange={setHome} errors={errors} />
            </Section>
          )}

          {step === 'rooms' && (
            <Section title="Which rooms does it have?" intro="Tap the rooms your home has. You can add or rename rooms later.">
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Counter label="Bedrooms" value={bedrooms} onChange={setBedrooms} />
                  <Counter label="Bathrooms" value={bathrooms} onChange={setBathrooms} />
                </div>
                {ROOM_GROUPS.map((g) => (
                  <ChipGroup key={g.title} title={g.title}>
                    {g.rooms.map((r) => (
                      <Chip key={r} label={r} on={picked.includes(r)} onClick={() => toggle(picked, setPicked, r)} />
                    ))}
                  </ChipGroup>
                ))}
                <AddYourOwn
                  label="Another room"
                  placeholder="e.g. Snug, Boot room"
                  items={customRooms}
                  onChange={setCustomRooms}
                />
                {rooms.length > 0 && (
                  <p className="text-sm text-ink-muted">
                    <span className="font-medium text-ink">{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}:</span>{' '}
                    {rooms.join(', ')}
                  </p>
                )}
                {errors.rooms && (
                  <p role="alert" className="text-sm text-alteration-fg">
                    {errors.rooms}
                  </p>
                )}
              </div>
            </Section>
          )}

          {step === 'systems' && (
            <Section
              title="And which systems?"
              intro="The workings of the house that aren't a room, so their records have a home. Skip any you're not sure about."
            >
              <div className="space-y-6">
                <ChipGroup title="Systems">
                  {SYSTEM_SUGGESTIONS.map((s) => (
                    <Chip key={s} label={s} on={systems.includes(s)} onClick={() => toggle(systems, setSystems, s)} />
                  ))}
                  {systems
                    .filter((s) => !SYSTEM_SUGGESTIONS.includes(s))
                    .map((s) => (
                      <Chip key={s} label={s} on onClick={() => toggle(systems, setSystems, s)} />
                    ))}
                </ChipGroup>
                <AddYourOwn
                  label="Another system"
                  placeholder="e.g. Water softener"
                  items={[]}
                  onChange={(added) => setSystems([...systems, ...added.filter((a) => !systems.includes(a))])}
                />
              </div>
            </Section>
          )}

          {step === 'details' && (
            <Section
              title="Room details"
              intro="Which floor each room is on, and its size in metres. All optional: skip now and add them from each room later."
            >
              <ul className="space-y-4">
                {rooms.map((room, i) => (
                  <li key={room} className="rounded-xl border border-line bg-surface p-4 md:p-5">
                    <h3 className="font-semibold">{room}</h3>
                    <div className="mt-3">
                      <RoomDetailsFields
                        id={`room-${i}`}
                        value={details[room] ?? EMPTY_ROOM}
                        onChange={(v) => setDetails((d) => ({ ...d, [room]: v }))}
                        error={roomError?.room === room ? roomError : undefined}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {errors.form && (
            <p role="alert" className="mt-6 text-sm text-alteration-fg">
              {errors.form}
            </p>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-button px-5 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
            >
              {saving ? 'Setting up...' : step === 'details' ? 'Finish' : 'Continue'}
            </button>
            {step === 'details' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void finish(false)}
                className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-surface-muted"
              >
                Skip details for now
              </button>
            )}
            {index > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => go(STEPS[index - 1])}
                className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
              >
                Back
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  )
}

function Section({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <section className="mt-2">
      <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">{title}</h1>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">{intro}</p>
      <div className="mt-8">{children}</div>
    </section>
  )
}

function ChipGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm ${
        on ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-surface text-ink-muted hover:border-stone-300 hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}

/** A small number with − and + buttons, for bedrooms and bathrooms. */
function Counter({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const id = `count-${label.toLowerCase()}`
  return (
    <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
      <span id={id} className="font-medium">
        {label}
      </span>
      <div className="flex items-center gap-3" role="group" aria-labelledby={id}>
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value === 0}
          onClick={() => onChange(value - 1)}
          className="flex size-9 items-center justify-center rounded-lg border border-line hover:bg-surface-muted disabled:opacity-40"
        >
          <Minus size={16} strokeWidth={1.5} aria-hidden />
        </button>
        <output aria-live="polite" className="w-6 text-center font-mono tabular-nums">
          {value}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= 12}
          onClick={() => onChange(value + 1)}
          className="flex size-9 items-center justify-center rounded-lg border border-line hover:bg-surface-muted disabled:opacity-40"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    </div>
  )
}

/** A text box and Add button for names not in the suggestions; added names show as removable chips. */
function AddYourOwn(props: { label: string; placeholder: string; items: string[]; onChange: (items: string[]) => void }) {
  const [text, setText] = useState('')
  const id = `add-${props.label.toLowerCase().replace(/\s+/g, '-')}`
  function add() {
    const name = text.trim().slice(0, 80)
    if (name && !props.items.some((i) => i.toLowerCase() === name.toLowerCase())) props.onChange([...props.items, name])
    setText('')
  }
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {props.label}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id={id}
          value={text}
          maxLength={80}
          placeholder={props.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none"
        />
        <button
          type="button"
          onClick={add}
          className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-surface-muted"
        >
          Add
        </button>
      </div>
      {props.items.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {props.items.map((i) => (
            <Chip key={i} label={`${i} ×`} on onClick={() => props.onChange(props.items.filter((x) => x !== i))} />
          ))}
        </div>
      )}
    </div>
  )
}
