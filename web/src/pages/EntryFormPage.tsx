import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bandage, CalendarCheck2, NotebookPen, Ruler, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { SpacePicker } from '../components/SpacePicker'
import { UploadZone } from '../components/UploadZone'
import { deleteAttachment, uploadAttachment, useAttachments } from '../lib/attachments'
import { categoryInfo } from '../lib/categories'
import { useEntry, useSaveEntry } from '../lib/entries'
import { checkFile, type PendingFile } from '../lib/files'
import { formatShortDate, fromPbDate, parseCost, toPbDate, todayISO } from '../lib/format'
import { useHouse } from '../lib/house'
import { shrinkImage } from '../lib/images'
import { CATEGORY_FIELDS, TILES, tileById, tileForEntry, tileValues, type TileField, type TileId } from '../lib/tiles'
import { useToast } from '../lib/toast'
import type { DoneBy, Entry } from '../lib/types'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'

const TILE_ICONS: Record<TileId, LucideIcon> = {
  routine: CalendarCheck2,
  repair: Bandage,
  project: Ruler,
  note: NotebookPen,
}

/** /entries/new and /entries/:id/edit */
export function EntryFormPage() {
  const { id } = useParams()
  const existing = useEntry(id)

  if (id && existing.isPending) {
    return <p className="px-5 pt-12 text-sm text-ink-subtle">Opening your logbook...</p>
  }
  if (id && existing.isError) {
    return (
      <p className="px-5 pt-12 text-sm text-ink-muted">
        We couldn't find this record. It may have been removed.
      </p>
    )
  }
  return <EntryForm key={id ?? 'new'} entry={existing.data} />
}

function EntryForm({ entry }: { entry?: Entry }) {
  const navigate = useNavigate()
  const toast = useToast()
  const house = useHouse()
  const [searchParams, setSearchParams] = useSearchParams()
  const save = useSaveEntry(entry?.id)
  const queryClient = useQueryClient()
  const existingFiles = useAttachments(entry?.id)

  // Step 1 (which tile) lives in the URL so Back returns to the picker; the
  // form's values live in state, so changing tile keeps what was typed.
  const tile = tileById(searchParams.get('tile')) ?? (entry ? tileForEntry(entry) : undefined)
  const choosing = !tile || searchParams.get('choose') === '1'

  function pickTile(id: TileId) {
    setRoutine(tileById(id)!.routine) // a tile presets the routine flag
    setSearchParams((p) => {
      const next = new URLSearchParams(p)
      next.delete('choose')
      next.set('tile', id)
      return next
    })
  }

  function changeTile() {
    setSearchParams((p) => {
      const next = new URLSearchParams(p)
      next.set('choose', '1')
      return next
    })
  }

  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry ? fromPbDate(entry.entry_date) : todayISO())
  const [space, setSpace] = useState(entry?.space ?? searchParams.get('space') ?? '')
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [cost, setCost] = useState(entry && entry.cost > 0 ? entry.cost.toFixed(2) : '')
  const [contractor, setContractor] = useState(entry?.contractor_name ?? '')
  const [routine, setRoutine] = useState(entry?.routine ?? false) // maintenance only; tiles preset it
  const [doneBy, setDoneBy] = useState<'' | DoneBy>(entry?.done_by ?? '')
  const [guaranteeUntil, setGuaranteeUntil] = useState(entry?.details?.guarantee_until ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState<PendingFile[]>([])
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([])
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [fileProgress, setFileProgress] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(0)

  async function addFiles(files: File[]) {
    setPreparing((n) => n + 1)
    const nextRejected: typeof rejected = []
    const accepted: PendingFile[] = []
    // One at a time: decoding several full-size photos at once can exhaust phone memory.
    for (const original of files) {
      const file = await shrinkImage(original)
      const reason = checkFile(file)
      if (reason) nextRejected.push({ name: original.name, reason })
      else accepted.push({ file, originalSize: original.size })
    }
    setRejected(nextRejected)
    setPending((p) => [...p, ...accepted])
    setPreparing((n) => n - 1)
  }

  function toggleRemoved(id: string) {
    setRemoved((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const backTo = entry ? `/entries/${entry.id}` : '/'

  if (!tile || choosing) {
    return <TilePicker current={tile?.id} backTo={backTo} isEdit={!!entry} onPick={pickTile} />
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedCost = parseCost(cost)
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = "Give this record a short title so it's easy to find later."
    if (!date) next.date = 'Add the date this happened.'
    if (CATEGORY_FIELDS[tile.category].includes('cost') && Number.isNaN(parsedCost)) {
      next.cost = 'Enter the cost as a number, like 450 or 450.00.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0 || !house.data) return

    let saved: Entry
    try {
      saved = await save.mutateAsync({
        house: house.data.id,
        space,
        title: title.trim(),
        entry_date: toPbDate(date),
        notes: notes.trim(),
        ...tileValues(tile.category, {
          routine,
          doneBy,
          contractor,
          cost: parsedCost,
          guaranteeUntil,
        }),
      })
    } catch {
      setErrors({ form: "We couldn't save this record just now. Your details are still here, so try again in a moment." })
      return
    }

    // The record is saved; now apply file changes one at a time.
    let failed = 0
    for (const id of removed) {
      try {
        await deleteAttachment(id)
      } catch {
        failed++
      }
    }
    for (const [i, { file }] of pending.entries()) {
      setFileProgress(`Adding files ${i + 1} of ${pending.length}...`)
      try {
        await uploadAttachment(saved.id, file)
      } catch {
        failed++
      }
    }
    setFileProgress(null)
    if (removed.size > 0 || pending.length > 0) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['attachments', saved.id] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }),
      ])
    }

    const where = saved.expand?.space?.name
    const when = formatShortDate(saved.entry_date)
    const message = entry ? `Changes saved · ${when}` : where ? `Filed to ${where} · ${when}` : `Filed · ${when}`
    const fileNote = failed === 1 ? ' · 1 file needs another try' : failed > 1 ? ` · ${failed} files need another try` : ''
    toast(message + fileNote)
    navigate(`/entries/${saved.id}`, { replace: true })
  }

  const busy = save.isPending || fileProgress !== null || preparing > 0
  const has = (f: TileField) => CATEGORY_FIELDS[tile.category].includes(f)
  const Icon = TILE_ICONS[tile.id]
  const isProject = tile.category === 'project'

  const uploads = (
    <UploadZone
      existing={existingFiles.data ?? []}
      removed={removed}
      onToggleRemoved={toggleRemoved}
      pending={pending}
      preparing={preparing > 0}
      onAdd={addFiles}
      onRemovePending={(index) => setPending((p) => p.filter((_, i) => i !== index))}
      rejected={rejected}
      hint={isProject ? 'Drawings, approvals and completion certificates' : undefined}
    />
  )

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {entry ? 'Back to record' : 'Timeline'}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">{entry ? 'Edit record' : tile.label}</h1>
      <div className="mt-3 flex items-center gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${categoryInfo(tile.category).className}`}>
          <Icon size={15} strokeWidth={1.5} aria-hidden />
          {categoryInfo(tile.category).label}
        </span>
        <button type="button" onClick={changeTile} className="text-sm text-ink-muted underline underline-offset-4 hover:text-ink">
          Change type
        </button>
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
        <div>
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tile.placeholder}
            maxLength={200}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? 'title-error' : undefined}
            className={inputClass}
          />
          <FieldError id="title-error" message={errors.title} />
        </div>

        <div>
          <label htmlFor="date" className={labelClass}>
            Date
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            aria-describedby={errors.date ? 'date-error' : undefined}
            className={`${inputClass} font-mono text-sm tabular-nums`}
          />
          <FieldError id="date-error" message={errors.date} />
        </div>

        <div className="space-y-6 border-t border-line pt-6">
          <p className="text-sm text-ink-subtle">Optional details</p>

          <SpacePicker value={space} onChange={setSpace} />

          {isProject && uploads}

          {has('routine') && (
            <div className="flex items-start gap-3">
              <input
                id="routine"
                type="checkbox"
                checked={routine}
                onChange={(e) => setRoutine(e.target.checked)}
                aria-describedby="routine-help"
                className="mt-0.5 size-5 accent-sage"
              />
              <div>
                <label htmlFor="routine" className={labelClass}>
                  Routine upkeep
                </label>
                <p id="routine-help" className="mt-0.5 text-sm text-ink-muted">
                  Regular jobs, like an annual service.
                </p>
              </div>
            </div>
          )}

          {has('doneBy') && (
            <Choice
              legend="Who did it?"
              value={doneBy}
              onChange={(v) => setDoneBy(v as '' | DoneBy)}
              options={[
                { value: 'me', label: 'I did' },
                { value: 'someone', label: 'Someone else' },
              ]}
            />
          )}

          {(has('cost') || (has('contractor') && doneBy !== 'me')) && (
            <div className="grid gap-6 sm:grid-cols-2">
              {has('cost') && (
                <div>
                  <label htmlFor="cost" className={labelClass}>
                    Cost (optional)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 mt-[3px] -translate-y-1/2 font-mono text-sm text-ink-subtle">
                      £
                    </span>
                    <input
                      id="cost"
                      inputMode="decimal"
                      value={cost}
                      onChange={(e) => setCost(e.target.value)}
                      placeholder="0.00"
                      aria-invalid={!!errors.cost}
                      aria-describedby={errors.cost ? 'cost-error' : undefined}
                      className={`${inputClass} pl-7 font-mono text-sm tabular-nums`}
                    />
                  </div>
                  <FieldError id="cost-error" message={errors.cost} />
                </div>
              )}
              {has('contractor') && doneBy !== 'me' && (
                <div>
                  <label htmlFor="contractor" className={labelClass}>
                    Contractor or supplier
                  </label>
                  <input
                    id="contractor"
                    value={contractor}
                    onChange={(e) => setContractor(e.target.value)}
                    maxLength={200}
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          )}

          {has('guarantee') && (
            <div>
              <label htmlFor="guarantee" className={labelClass}>
                Guarantee until
              </label>
              <input
                id="guarantee"
                type="date"
                value={guaranteeUntil}
                onChange={(e) => setGuaranteeUntil(e.target.value)}
                className={`${inputClass} font-mono text-sm tabular-nums sm:max-w-60`}
              />
            </div>
          )}

          <div>
            <label htmlFor="notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="notes"
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              aria-describedby="notes-help"
              className={`${inputClass} leading-relaxed`}
            />
            <p id="notes-help" className="mt-1.5 text-sm text-ink-muted">
              Start a line with “-” for a bullet point. Links become clickable.
            </p>
          </div>

          {!isProject && uploads}
        </div>

        {errors.form && (
          <p role="alert" className="text-sm text-alteration-fg">
            {errors.form}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={busy || !house.data}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-70"
          >
            {fileProgress ?? (save.isPending ? 'Filing...' : entry ? 'Save changes' : 'Save record')}
          </button>
          <Link to={backTo} className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  )
}

function TilePicker(props: { current?: TileId; backTo: string; isEdit: boolean; onPick: (id: TileId) => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={props.backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {props.isEdit ? 'Back to record' : 'Timeline'}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">What are you logging?</h1>

      <section className="mt-8" aria-labelledby="happened">
        <h2 id="happened" className="text-lg font-semibold">
          Something that happened
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {TILES.map((t) => {
            const Icon = TILE_ICONS[t.id]
            const selected = props.current === t.id
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => props.onPick(t.id)}
                  aria-pressed={props.isEdit ? selected : undefined}
                  className={`flex w-full items-center gap-4 rounded-xl border bg-surface p-4 text-left hover:border-stone-300 ${
                    selected ? 'border-ink' : 'border-line'
                  }`}
                >
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${categoryInfo(t.category).className}`}>
                    <Icon size={22} strokeWidth={1.5} aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold">{t.label}</span>
                    <span className="block text-sm text-ink-muted">{t.hint}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

function Choice(props: {
  legend: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}): ReactNode {
  return (
    <fieldset>
      <legend className={labelClass}>{props.legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
        {props.options.map((o) => {
          const selected = props.value === o.value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              // Tapping the selected option again clears it: every choice is optional.
              onClick={() => props.onChange(selected ? '' : o.value)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                selected ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-surface text-ink-muted hover:border-stone-300 hover:text-ink'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-sm text-alteration-fg">
      {message}
    </p>
  )
}
