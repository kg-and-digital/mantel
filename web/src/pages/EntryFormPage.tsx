import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Choice } from '../components/Choice'
import { SpacePicker } from '../components/SpacePicker'
import { TilePicker } from '../components/TilePicker'
import { UploadZone } from '../components/UploadZone'
import { failedFilesNote, useFileChanges } from '../hooks/useFileChanges'
import { useAttachments } from '../lib/attachments'
import { CATEGORIES, categoryInfo } from '../lib/categories'
import { useEntry, useSaveEntry } from '../lib/entries'
import { formatShortDate, fromPbDate, parseCost, toPbDate, todayISO } from '../lib/format'
import { LIMITS, detailDateProblem, latestRecordDate, recordDateProblem } from '../lib/limits'
import { useHouse } from '../lib/house'
import { TILE_ICONS } from '../lib/icons'
import { CATEGORY_FIELDS, tileById, tileForEntry, tileValues, type Tile, type TileField } from '../lib/tiles'
import { useToast } from '../lib/toast'
import type { Category, DoneBy, Entry } from '../lib/types'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'


/**
 * /entries/new: "What are you logging?", then the form for that tile (?tile=…).
 * /entries/:id/edit: the form, with the category as chips.
 * Leaving a new form, back to the tiles or anywhere else, discards what was typed: the form is
 * keyed on its tile, so it starts empty every time.
 */
export function EntryFormPage() {
  const { id } = useParams()
  const existing = useEntry(id)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const space = searchParams.get('space') ?? ''
  const tile = tileById(searchParams.get('tile'))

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
  if (existing.data) return <EntryForm key={existing.data.id} entry={existing.data} />

  if (!tile) {
    return (
      <TilePicker
        backTo="/"
        backLabel="Timeline"
        events={{
          onPick: (next) =>
            setSearchParams((p) => {
              const params = new URLSearchParams(p)
              params.set('tile', next)
              return params
            }),
        }}
        things={{
          onPick: (kind) =>
            navigate(`/things/new?kind=${kind}${space ? `&space=${space}` : ''}`, {
              state: { back: `/entries/new${space ? `?space=${space}` : ''}` },
            }),
        }}
      />
    )
  }
  return <EntryForm key={tile.id} tile={tile} />
}

function EntryForm({ entry, tile: chosenTile }: { entry?: Entry; tile?: Tile }) {
  const navigate = useNavigate()
  const toast = useToast()
  const house = useHouse()
  const [searchParams] = useSearchParams()
  const save = useSaveEntry(entry?.id)
  const queryClient = useQueryClient()
  const existingFiles = useAttachments(entry?.id)

  // A new record's category comes from its tile; an edited one can change it with the chips.
  const [category, setCategory] = useState<Category>(entry?.category ?? chosenTile!.category)
  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry ? fromPbDate(entry.entry_date) : todayISO())
  const [space, setSpace] = useState(entry?.space ?? searchParams.get('space') ?? '')
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [cost, setCost] = useState(entry && entry.cost > 0 ? entry.cost.toFixed(2) : '')
  const [contractor, setContractor] = useState(entry?.contractor_name ?? '')
  const [routine, setRoutine] = useState(entry?.routine ?? chosenTile!.routine) // maintenance only; tiles preset it
  const [doneBy, setDoneBy] = useState<'' | DoneBy>(entry?.done_by ?? '')
  const [guaranteeUntil, setGuaranteeUntil] = useState(entry?.details?.guarantee_until ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const files = useFileChanges()

  const tile = chosenTile ?? tileForEntry({ category, routine })
  const fromSpace = searchParams.get('space')
  // Back from a new form goes to the tiles (replacing this page, so the form isn't kept); Cancel leaves.
  const backTo = entry ? `/entries/${entry.id}` : `/entries/new${fromSpace ? `?space=${fromSpace}` : ''}`
  const cancelTo = entry ? `/entries/${entry.id}` : '/'

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedCost = parseCost(cost)
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = "Give this record a short title so it's easy to find later."
    if (!date) next.date = 'Add the date this happened.'
    else if (recordDateProblem(date)) next.date = recordDateProblem(date)
    if (CATEGORY_FIELDS[category].includes('cost') && Number.isNaN(parsedCost)) {
      next.cost = 'Enter the cost as a number, like 450 or 450.00.'
    } else if (parsedCost !== null && parsedCost > LIMITS.maxCost) {
      next.cost = 'Costs go up to £10,000,000. Check the amount.'
    }
    if (has('guarantee') && guaranteeUntil && detailDateProblem(guaranteeUntil)) {
      next.guarantee = detailDateProblem(guaranteeUntil)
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
        ...tileValues(category, {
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

    // The record is saved; now apply file changes.
    const failed = await files.apply({ entry: saved.id })
    if (files.hasChanges) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['attachments', saved.id] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }),
      ])
    }

    const where = saved.expand?.space?.name
    const when = formatShortDate(saved.entry_date)
    const message = entry ? `Changes saved · ${when}` : where ? `Filed to ${where} · ${when}` : `Filed · ${when}`
    toast(message + failedFilesNote(failed))
    navigate(`/entries/${saved.id}`, { replace: true })
  }

  const busy = save.isPending || files.progress !== null || files.preparing
  const has = (f: TileField) => CATEGORY_FIELDS[category].includes(f)
  const Icon = TILE_ICONS[tile.id]
  const isProject = category === 'project'

  const uploads = (
    <UploadZone
      existing={existingFiles.data ?? []}
      removed={files.removed}
      onToggleRemoved={files.toggleRemoved}
      pending={files.pending}
      preparing={files.preparing}
      onAdd={files.addFiles}
      onRemovePending={files.removePending}
      rejected={files.rejected}
      hint={isProject ? 'Drawings, approvals and completion certificates' : undefined}
    />
  )

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={backTo} replace={!entry} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {entry ? 'Back to record' : 'Back'}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">{entry ? 'Edit record' : tile.label}</h1>
      {!entry && (
        <div className="mt-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${categoryInfo(category).className}`}>
            <Icon size={15} strokeWidth={1.5} aria-hidden />
            {categoryInfo(category).label}
          </span>
        </div>
      )}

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
            min={LIMITS.earliestDate}
            max={latestRecordDate()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            aria-describedby={errors.date ? 'date-error' : undefined}
            className={`${inputClass} font-mono text-sm tabular-nums`}
          />
          <FieldError id="date-error" message={errors.date} />
        </div>

        {entry && (
          <Choice
            legend="Category"
            required
            value={category}
            onChange={(v) => setCategory(v as Category)}
            options={CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
          />
        )}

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
                min={LIMITS.earliestDate}
                max={LIMITS.latestDetailDate}
                value={guaranteeUntil}
                onChange={(e) => setGuaranteeUntil(e.target.value)}
                aria-invalid={!!errors.guarantee}
                aria-describedby={errors.guarantee ? 'guarantee-error' : undefined}
                className={`${inputClass} font-mono text-sm tabular-nums sm:max-w-60`}
              />
              <FieldError id="guarantee-error" message={errors.guarantee} />
            </div>
          )}

          <div>
            <label htmlFor="notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="notes"
              rows={5}
              maxLength={LIMITS.notes}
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
            className="rounded-lg bg-button px-5 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
          >
            {files.progress ?? (save.isPending ? 'Filing...' : entry ? 'Save changes' : 'Save record')}
          </button>
          <Link to={cancelTo} className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted">
            Cancel
          </Link>
        </div>
      </form>
    </main>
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
