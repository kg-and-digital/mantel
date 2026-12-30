import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Choice } from '../components/Choice'
import { DimensionsInput } from '../components/DimensionsInput'
import { SpacePicker } from '../components/SpacePicker'
import { TilePicker } from '../components/TilePicker'
import { UploadZone } from '../components/UploadZone'
import { failedFilesNote, useFileChanges } from '../hooks/useFileChanges'
import { useItemAttachments } from '../lib/attachments'
import { useSpaces } from '../lib/entries'
import { useHouse } from '../lib/house'
import { THING_ICONS } from '../lib/icons'
import { useItem, useSaveItem } from '../lib/items'
import { LIMITS } from '../lib/limits'
import { dimensionsFrom, measurementDetails } from '../lib/measurements'
import { formValues, itemDetails, thingKind, visibleFields, type ThingField, type ThingKind } from '../lib/things'
import { useToast } from '../lib/toast'
import type { Item, ItemKind } from '../lib/types'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'

/**
 * /things/new?kind=…&space=… and /things/:id/edit. A thing's kind is fixed once it exists.
 * Leaving a new form discards what was typed: the form is keyed on its kind and starts empty.
 */
export function ItemFormPage() {
  const { id } = useParams()
  const existing = useItem(id)
  const [searchParams, setSearchParams] = useSearchParams()
  const space = searchParams.get('space') ?? ''
  const kind = thingKind(searchParams.get('kind'))

  if (id && existing.isPending) return <p className="px-5 pt-12 text-sm text-ink-subtle">Opening your logbook...</p>
  if (id && existing.isError) {
    return <p className="px-5 pt-12 text-sm text-ink-muted">We couldn't find this. It may have been removed.</p>
  }
  if (existing.data) return <ItemForm key={existing.data.id} item={existing.data} kind={thingKind(existing.data.kind)!} />

  if (!kind) {
    return (
      <TilePicker
        backTo={space ? `/spaces/${space}` : '/spaces'}
        backLabel="Spaces"
        things={{
          onPick: (next: ItemKind) =>
            setSearchParams(
              (p) => {
                const params = new URLSearchParams(p)
                params.set('kind', next)
                return params
              },
              { state: { back: `/things/new${space ? `?space=${space}` : ''}` } },
            ),
        }}
      />
    )
  }
  return <ItemForm key={kind.kind} kind={kind} />
}

function ItemForm({ item, kind }: { item?: Item; kind: ThingKind }) {
  const navigate = useNavigate()
  const toast = useToast()
  const house = useHouse()
  const queryClient = useQueryClient()
  const save = useSaveItem(item?.id)
  const existingFiles = useItemAttachments(item?.id)
  const files = useFileChanges()
  const spaces = useSpaces()
  const [searchParams] = useSearchParams()
  // Opened from the tiles? Then Back returns there (see EntryFormPage and the picker above).
  const location = useLocation()
  const fromPicker = (location.state as { back?: string } | null)?.back

  const [name, setName] = useState(item?.name ?? '')
  const [space, setSpace] = useState(item?.space ?? searchParams.get('space') ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [values, setValues] = useState<Record<string, string>>(formValues(item?.details ?? null))
  const [dims, setDims] = useState(() => dimensionsFrom(item?.details))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const tab = kind.kind === 'measurement' ? '?tab=measurements' : ''
  const cancelTo = item ? `/things/${item.id}` : space ? `/spaces/${space}${tab}` : '/spaces'
  const backTo = fromPicker ?? cancelTo

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = "Give this a short name so it's easy to find later."
    const result = kind.kind === 'measurement' ? measurementDetails(dims) : itemDetails(kind, values)
    const isRoom = spaces.data?.some((s) => s.id === space && s.type === 'room')
    if (kind.kind === 'measurement' && !isRoom) next.space = 'Choose the room this measurement is in.'
    if ('error' in result && result.error) next[result.field] = result.error
    const hasFile = files.pending.length > 0 || (existingFiles.data ?? []).some((a) => !files.removed.has(a.id))
    if (kind.kind === 'document' && !hasFile) next.files = "Add the document itself, so it's here when you need it."
    setErrors(next)
    if (Object.keys(next).length > 0 || !house.data || !('details' in result)) return

    let saved: Item
    try {
      saved = await save.mutateAsync({
        house: house.data.id,
        space,
        kind: kind.kind,
        name: name.trim(),
        details: result.details ?? null,
        notes: notes.trim(),
      })
    } catch {
      setErrors({ form: "We couldn't save this just now. Your details are still here, so try again in a moment." })
      return
    }

    const failed = await files.apply({ item: saved.id })
    if (files.hasChanges) await queryClient.invalidateQueries({ queryKey: ['attachments', 'item', saved.id] })

    const where = saved.expand?.space?.name
    toast((item ? 'Changes saved' : where ? `Added to ${where}` : 'Added to the whole house') + failedFilesNote(failed))
    navigate(`/things/${saved.id}`, { replace: true })
  }

  const Icon = THING_ICONS[kind.kind]
  const busy = save.isPending || files.progress !== null || files.preparing
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }))

  const uploads = (
    <div>
      <UploadZone
        existing={existingFiles.data ?? []}
        removed={files.removed}
        onToggleRemoved={files.toggleRemoved}
        pending={files.pending}
        preparing={files.preparing}
        onAdd={files.addFiles}
        onRemovePending={files.removePending}
        rejected={files.rejected}
        hint={kind.uploadHint}
      />
      <FieldError id="files-error" message={errors.files} />
    </div>
  )

  return (
    <main className="mx-auto max-w-xl px-5 pt-6 md:pt-12">
      <Link to={backTo} replace={!!fromPicker} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {item || space || fromPicker ? 'Back' : 'Spaces'}
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight">{item ? 'Edit' : kind.label}</h1>
      <div className="mt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-sm font-medium text-ink-muted">
          <Icon size={15} strokeWidth={1.5} aria-hidden />
          {kind.label}
        </span>
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
        <div>
          <label htmlFor="name" className={labelClass}>
            Name
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={kind.placeholder}
            maxLength={200}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className={inputClass}
          />
          <FieldError id="name-error" message={errors.name} />
        </div>

        {kind.kind === 'document' && uploads}
        {kind.kind === 'measurement' && (
          <>
            <DimensionsInput value={dims} onChange={setDims} errors={errors} />
            <SpacePicker value={space} onChange={setSpace} roomsOnly error={errors.space} />
          </>
        )}

        <div className="space-y-6 border-t border-line pt-6">
          <p className="text-sm text-ink-subtle">Optional details</p>
          {kind.kind !== 'measurement' && <SpacePicker value={space} onChange={setSpace} />}
          {visibleFields(kind, values).map((f) => (
            <Field key={f.key} field={f} value={values[f.key] ?? ''} error={errors[f.key]} onChange={(v) => set(f.key, v)} />
          ))}
          <div>
            <label htmlFor="notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="notes"
              rows={4}
              maxLength={LIMITS.notes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${inputClass} leading-relaxed`}
            />
          </div>
          {kind.kind !== 'document' && uploads}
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
            {files.progress ?? (save.isPending ? 'Saving...' : item ? 'Save changes' : 'Save')}
          </button>
          <Link to={cancelTo} className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  )
}

/** One kind-specific field, drawn from its definition in lib/things.ts. */
function Field({ field, value, error, onChange }: { field: ThingField; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `thing-${field.key}`
  if (field.type === 'choice') {
    return <Choice legend={field.label} value={value} onChange={onChange} options={field.options ?? []} />
  }
  const mono = field.mono || field.type !== 'text' ? 'font-mono text-sm tabular-nums' : ''
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {field.label}
      </label>
      <div className="relative">
        {field.type === 'money' && (
          <span className="pointer-events-none absolute left-3 top-1/2 mt-[3px] -translate-y-1/2 font-mono text-sm text-ink-subtle">
            £
          </span>
        )}
        <input
          id={id}
          type={field.type === 'date' ? 'date' : 'text'}
          min={field.type === 'date' ? LIMITS.earliestDate : undefined}
          max={field.type === 'date' ? LIMITS.latestDetailDate : undefined}
          inputMode={field.type === 'money' ? 'decimal' : undefined}
          placeholder={field.type === 'money' ? '0.00' : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={200}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputClass} ${mono} ${field.type === 'money' ? 'pl-7' : ''} ${field.type === 'date' ? 'sm:max-w-60' : ''}`}
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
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
