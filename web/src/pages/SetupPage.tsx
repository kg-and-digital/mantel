import { useQueryClient } from '@tanstack/react-query'
import { LogOut, Minus, Plus, X, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { HomeDetailsFields } from '../components/HomeDetailsFields'
import { RoomDetailsFields } from '../components/RoomDetailsFields'
import { useLogOut } from '../lib/auth'
import { pb } from '../lib/pb'
import { homeDetails, homeDraft, type HomeDraft } from '../lib/home'
import { useHouse } from '../lib/house'
import { ROOM_ICONS, SYSTEM_FALLBACK_ICON, SYSTEM_ICONS } from '../lib/icons'
import {
  EMPTY_ROOM,
  ROOM_GROUPS,
  SYSTEM_SUGGESTIONS,
  roomDetails,
  roomNameProblem,
  roomNames,
  type RoomDraft,
} from '../lib/rooms'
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
  const [pickedSystems, setPickedSystems] = useState<string[]>([])
  const [customSystems, setCustomSystems] = useState<string[]>([])
  const [systemRenames, setSystemRenames] = useState<Record<string, string>>({})
  const [details, setDetails] = useState<Record<string, RoomDraft>>({})
  // New names for chosen rooms, keyed by the suggested name ("Bedroom 1" → "Main bedroom").
  const [renames, setRenames] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [roomError, setRoomError] = useState<{ room: string; field: string; message: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // Rooms are keyed by their suggested name; nameOf gives the name the owner chose.
  const rooms = roomNames(picked, bedrooms, bathrooms, customRooms)
  const nameOf = (room: string) => (renames[room] ?? room).trim()
  // Systems work the same way: suggestions in their listed order, then the owner's own.
  const systems = [...SYSTEM_SUGGESTIONS.filter((s) => pickedSystems.includes(s)), ...customSystems]
  const systemName = (system: string) => (systemRenames[system] ?? system).trim()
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
        const name = nameOf(room)
        const data = { house: house.id, name, type: 'room', ...(size && 'details' in size ? size.details : {}) }
        const found = byName.get(name.toLowerCase())
        if (found) await pb.collection('spaces').update(found.id, data)
        else await pb.collection('spaces').create(data)
      }
      for (const system of systems) {
        const name = systemName(system)
        if (!byName.has(name.toLowerCase())) {
          await pb.collection('spaces').create({ house: house.id, name, type: 'system' })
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
      const problem = roomNameProblem(rooms.map(nameOf))
      if (problem) return setErrors({ rooms: problem })
      return go('systems')
    }
    if (step === 'systems') {
      // Rooms and systems share the Spaces page, so no two may share a name.
      const problem = roomNameProblem([...rooms.map(nameOf), ...systems.map(systemName)], 'spaces')
      if (problem) return setErrors({ systems: problem })
      return go('details')
    }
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
            <Section title="Which rooms does it have?" intro="Tap the rooms your home has, then rename any you like. You can add more later.">
              <div className="space-y-8">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">Bedrooms and bathrooms</p>
                  <div className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface">
                    <Counter label="Bedrooms" hint="e.g. Main, Guest, Children's" value={bedrooms} onChange={setBedrooms} />
                    <Counter label="Bathrooms" hint="Family bathrooms and en-suites" value={bathrooms} onChange={setBathrooms} />
                  </div>
                </div>

                {ROOM_GROUPS.map((g) => (
                  <TileGroup
                    key={g.title}
                    title={g.title}
                    onSelectAll={() => setPicked([...picked, ...g.rooms.filter((r) => !picked.includes(r))])}
                    onClear={() => setPicked(picked.filter((r) => !g.rooms.includes(r)))}
                  >
                    {g.rooms.map((r) => (
                      <Tile
                        key={r}
                        label={r}
                        icon={ROOM_ICONS[r]}
                        on={picked.includes(r)}
                        onClick={() => toggle(picked, setPicked, r)}
                      />
                    ))}
                  </TileGroup>
                ))}

                <AddYourOwn label="Another room" placeholder="e.g. Snug, Boot room" items={customRooms} onChange={setCustomRooms} />

                <NameList
                  id="your-rooms"
                  title="Your rooms"
                  hint="Rename any of them, like Main bedroom or Children's room."
                  keys={rooms}
                  value={(room) => renames[room] ?? room}
                  onRename={(room, name) => setRenames((r) => ({ ...r, [room]: name }))}
                  // Counted rooms are removed with the − buttons above.
                  onRemove={(room) =>
                    picked.includes(room)
                      ? setPicked(picked.filter((r) => r !== room))
                      : customRooms.includes(room)
                        ? setCustomRooms(customRooms.filter((r) => r !== room))
                        : null
                  }
                  removable={(room) => picked.includes(room) || customRooms.includes(room)}
                />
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
              <div className="space-y-8">
                <TileGroup
                  title="Systems"
                  onSelectAll={() => setPickedSystems([...SYSTEM_SUGGESTIONS])}
                  onClear={() => setPickedSystems([])}
                >
                  {SYSTEM_SUGGESTIONS.map((s) => (
                    <Tile
                      key={s}
                      label={s}
                      icon={SYSTEM_ICONS[s] ?? SYSTEM_FALLBACK_ICON}
                      on={pickedSystems.includes(s)}
                      onClick={() => toggle(pickedSystems, setPickedSystems, s)}
                    />
                  ))}
                </TileGroup>
                <AddYourOwn
                  label="Another system"
                  placeholder="e.g. Solar panels, Water softener"
                  items={customSystems}
                  onChange={setCustomSystems}
                />
                <NameList
                  id="your-systems"
                  title="Your systems"
                  hint="Rename any of them, or remove one with ×."
                  keys={systems}
                  value={(system) => systemRenames[system] ?? system}
                  onRename={(system, name) => setSystemRenames((r) => ({ ...r, [system]: name }))}
                  onRemove={(system) =>
                    pickedSystems.includes(system)
                      ? setPickedSystems(pickedSystems.filter((x) => x !== system))
                      : setCustomSystems(customSystems.filter((x) => x !== system))
                  }
                  removable={() => true}
                />
                {errors.systems && (
                  <p role="alert" className="text-sm text-alteration-fg">
                    {errors.systems}
                  </p>
                )}
              </div>
            </Section>
          )}

          {step === 'details' && (
            <Section
              title="Room details"
              intro="Each room's size in metres. All optional: skip now and add them from each room later."
            >
              <ul className="space-y-4">
                {rooms.map((room, i) => (
                  <li key={room} className="rounded-xl border border-line bg-surface p-4 md:p-5">
                    <RoomDetailsFields
                        title={<h3 className="font-semibold">{nameOf(room)}</h3>}
                        id={`room-${i}`}
                        value={details[room] ?? EMPTY_ROOM}
                        onChange={(v) => setDetails((d) => ({ ...d, [room]: v }))}
                        error={roomError?.room === room ? roomError : undefined}
                      />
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

/** A row with an icon, label, hint, and − / + buttons: bedrooms and bathrooms. */
function Counter(props: { label: string; hint: string; value: number; onChange: (n: number) => void }) {
  const { label, value, onChange } = props
  const id = `count-${label.toLowerCase()}`
  const Icon = ROOM_ICONS[label]
  return (
    <div className="flex items-center gap-4 px-4 py-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted">
        <Icon size={20} strokeWidth={1.5} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span id={id} className="block font-semibold">
          {label}
        </span>
        <span className="block text-sm text-ink-muted">{props.hint}</span>
      </span>
      <div className="flex shrink-0 items-center gap-2" role="group" aria-labelledby={id}>
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value === 0}
          onClick={() => onChange(value - 1)}
          className="flex size-10 items-center justify-center rounded-lg border border-line hover:bg-surface-muted disabled:opacity-40"
        >
          <Minus size={16} strokeWidth={1.5} aria-hidden />
        </button>
        <output aria-live="polite" className="w-7 text-center font-mono text-lg tabular-nums">
          {value}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= 12}
          onClick={() => onChange(value + 1)}
          className="flex size-10 items-center justify-center rounded-lg border border-line hover:bg-surface-muted disabled:opacity-40"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    </div>
  )
}

/** A group of room tiles with Select all and Clear. */
function TileGroup(props: { title: string; onSelectAll: () => void; onClear: () => void; children: ReactNode }) {
  const id = `group-${props.title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
          {props.title}
        </h2>
        <div className="flex items-center gap-1 text-sm">
          <button type="button" onClick={props.onSelectAll} className="rounded-md px-2 py-1 font-medium text-ink hover:bg-surface-muted">
            Select all
          </button>
          <span className="h-4 w-px bg-line" aria-hidden />
          <button type="button" onClick={props.onClear} className="rounded-md px-2 py-1 text-ink-muted hover:bg-surface-muted hover:text-ink">
            Clear
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">{props.children}</div>
    </section>
  )
}

/** A suggestion as a tile with its icon; dark when chosen. */
function Tile({ label, icon: Icon, on, onClick }: { label: string; icon?: LucideIcon; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border p-3 text-left text-[0.9375rem] font-medium ${
        on ? 'border-ink bg-ink text-on-ink' : 'border-line bg-surface text-ink hover:border-line-strong'
      }`}
    >
      {Icon && (
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-on-ink/15' : 'bg-surface-muted text-ink-muted'}`}>
          <Icon size={20} strokeWidth={1.5} aria-hidden />
        </span>
      )}
      <span className="min-w-0">{label}</span>
    </button>
  )
}

/** The chosen rooms or systems, each with an editable name and (where allowed) a × to remove it. */
function NameList(props: {
  id: string
  title: string
  hint: string
  keys: string[]
  value: (key: string) => string
  onRename: (key: string, name: string) => void
  onRemove: (key: string) => void
  removable: (key: string) => boolean
}) {
  if (props.keys.length === 0) return null
  return (
    <section aria-labelledby={props.id}>
      <h2 id={props.id} className="text-lg font-semibold">
        {props.title} <span className="font-mono text-sm font-normal tabular-nums text-ink-subtle">{props.keys.length}</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{props.hint}</p>
      <ul className="mt-3 space-y-2">
        {props.keys.map((key) => (
          <li key={key} className="flex items-center gap-2">
            <input
              aria-label={`Name for ${key}`}
              value={props.value(key)}
              maxLength={80}
              onChange={(e) => props.onRename(key, e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none"
            />
            {props.removable(key) ? (
              <button
                type="button"
                aria-label={`Remove ${props.value(key).trim() || key}`}
                onClick={() => props.onRemove(key)}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X size={18} strokeWidth={1.5} aria-hidden />
              </button>
            ) : (
              <span className="size-11 shrink-0" aria-hidden />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A text box and Add button for names not in the suggestions; added names appear in the list below it. */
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
    </div>
  )
}
