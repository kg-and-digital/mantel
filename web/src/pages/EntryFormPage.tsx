import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { UploadZone } from '../components/UploadZone'
import { deleteAttachment, uploadAttachment, useAttachments } from '../lib/attachments'
import { checkFile, type PendingFile } from '../lib/files'
import { shrinkImage } from '../lib/images'
import { useToast } from '../lib/toast'
import { CATEGORIES } from '../lib/categories'
import { useEntry, useSaveEntry, useSpaces } from '../lib/entries'
import { formatShortDate, fromPbDate, parseCost, toPbDate, todayISO } from '../lib/format'
import { useHouse } from '../lib/house'
import type { Category, Entry } from '../lib/types'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'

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
  const [searchParams] = useSearchParams()
  const spaces = useSpaces()
  const save = useSaveEntry(entry?.id)
  const queryClient = useQueryClient()
  const existingFiles = useAttachments(entry?.id)

  const [title, setTitle] = useState(entry?.title ?? '')
  const [date, setDate] = useState(entry ? fromPbDate(entry.entry_date) : todayISO())
  const [category, setCategory] = useState<Category | ''>(entry?.category ?? '')
  const [space, setSpace] = useState(entry?.space ?? searchParams.get('space') ?? '')
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [cost, setCost] = useState(entry && entry.cost > 0 ? entry.cost.toFixed(2) : '')
  const [contractor, setContractor] = useState(entry?.contractor_name ?? '')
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

  const rooms = spaces.data?.filter((s) => s.type === 'room') ?? []
  const systems = spaces.data?.filter((s) => s.type === 'system') ?? []

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsedCost = parseCost(cost)
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = "Give this record a short title so it's easy to find later."
    if (!date) next.date = 'Add the date the work was done.'
    if (!category) next.category = "Choose the kind of work so it's easy to filter later."
    if (Number.isNaN(parsedCost)) next.cost = 'Enter the cost as a number, like 450 or 450.00.'
    setErrors(next)
    if (Object.keys(next).length > 0 || !category || !house.data) return

    let saved: Entry
    try {
      saved = await save.mutateAsync({
        house: house.data.id,
        space,
        title: title.trim(),
        entry_date: toPbDate(date),
        category,
        notes: notes.trim(),
        cost: parsedCost,
        contractor_name: contractor.trim(),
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
    navigate(`/entries/${saved.id}`, { replace: !!entry })
  }

  const busy = save.isPending || fileProgress !== null || preparing > 0

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link
        to={entry ? `/entries/${entry.id}` : '/'}
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {entry ? 'Back to record' : 'Timeline'}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">
        {entry ? 'Edit record' : 'Log work'}
      </h1>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
        <div>
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Boiler annual service"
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

        <fieldset>
          <legend className={labelClass}>Category</legend>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-describedby={errors.category ? 'category-error' : undefined}>
            {CATEGORIES.map((c) => {
              const selected = category === c.value
              return (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategory(c.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm ${
                    selected
                      ? `${c.className} border-transparent font-semibold`
                      : 'border-line bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {c.label}
                </button>
              )
            })}
          </div>
          <FieldError id="category-error" message={errors.category} />
        </fieldset>

        <div className="space-y-6 border-t border-line pt-6">
          <p className="text-sm text-ink-subtle">Optional details</p>

          <div>
            <label htmlFor="space" className={labelClass}>
              Space or system
            </label>
            <select id="space" value={space} onChange={(e) => setSpace(e.target.value)} className={inputClass}>
              <option value="">Whole house / not specific</option>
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

          <div className="grid gap-6 sm:grid-cols-2">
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
          </div>

          <UploadZone
            existing={existingFiles.data ?? []}
            removed={removed}
            onToggleRemoved={toggleRemoved}
            pending={pending}
            preparing={preparing > 0}
            onAdd={addFiles}
            onRemovePending={(index) => setPending((p) => p.filter((_, i) => i !== index))}
            rejected={rejected}
          />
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
          <Link
            to={entry ? `/entries/${entry.id}` : '/'}
            className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
          >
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
