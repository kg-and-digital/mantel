import { Camera, FileText, Paperclip, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { fileUrl, useFileToken } from '../lib/attachments'
import { PICKER_ACCEPT, type PendingFile } from '../lib/files'
import { formatFileSize } from '../lib/format'
import type { Attachment } from '../lib/types'

interface Props {
  existing: Attachment[]
  removed: Set<string>
  onToggleRemoved: (id: string) => void
  pending: PendingFile[]
  preparing: boolean
  onAdd: (files: File[]) => void
  onRemovePending: (index: number) => void
  rejected: { name: string; reason: string }[]
  /** Extra guidance under the prompt, e.g. for alterations. */
  hint?: string
}

export function UploadZone({ existing, removed, onToggleRemoved, pending, preparing, onAdd, onRemovePending, rejected, hint }: Props) {
  const [dragging, setDragging] = useState(false)
  const filesInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const token = useFileToken()

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    onAdd([...e.dataTransfer.files])
  }

  function onPick(input: HTMLInputElement | null) {
    if (!input?.files) return
    onAdd([...input.files])
    input.value = '' // allow picking the same file again
  }

  return (
    <div>
      <p className="block text-sm font-medium">Photos and documents</p>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mt-1.5 rounded-xl border border-dashed p-5 text-center ${
          dragging ? 'border-accent bg-surface-muted' : 'border-line-strong bg-surface'
        }`}
      >
        <p className="text-[0.9375rem] text-ink-muted">Add photos, receipts, or PDF manuals</p>
        {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
        <p className="mt-1 font-mono text-xs uppercase tracking-wider text-ink-subtle">JPG · PNG · WebP · PDF · up to 10 MB</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            className="hidden items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted pointer-coarse:inline-flex"
          >
            <Camera size={16} strokeWidth={1.5} aria-hidden />
            Add photo
          </button>
          <button
            type="button"
            onClick={() => filesInput.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
          >
            <Paperclip size={16} strokeWidth={1.5} aria-hidden />
            Choose files
          </button>
        </div>
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => onPick(e.currentTarget)}
        />
        <input
          ref={filesInput}
          type="file"
          multiple
          accept={PICKER_ACCEPT}
          className="hidden"
          onChange={(e) => onPick(e.currentTarget)}
        />
      </div>

      {preparing && <p className="mt-3 text-sm text-ink-subtle">Preparing photos...</p>}

      {rejected.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 text-sm text-alteration-fg">
          {rejected.map((r, i) => (
            <li key={i}>
              <span className="font-medium">{r.name}</span>: {r.reason}
            </li>
          ))}
        </ul>
      )}

      {(existing.length > 0 || pending.length > 0) && (
        <ul className="mt-4 space-y-2">
          {existing.map((a) => {
            const isRemoved = removed.has(a.id)
            return (
              <FileRow
                key={a.id}
                name={a.file_name}
                size={a.file_size}
                thumb={a.file_type === 'image' && token.data ? fileUrl(a, token.data, '400x300') : undefined}
                note={isRemoved ? 'Will be removed when you save' : undefined}
                dimmed={isRemoved}
                action={
                  <button
                    type="button"
                    onClick={() => onToggleRemoved(a.id)}
                    aria-label={isRemoved ? `Keep ${a.file_name}` : `Remove ${a.file_name}`}
                    className="rounded-lg p-2 text-ink-subtle hover:bg-surface hover:text-ink"
                  >
                    {isRemoved ? <Undo2 size={16} strokeWidth={1.5} aria-hidden /> : <X size={16} strokeWidth={1.5} aria-hidden />}
                  </button>
                }
              />
            )
          })}
          {pending.map((p, i) => (
            <PendingRow key={`${p.file.name}-${p.file.size}-${i}`} pending={p} onRemove={() => onRemovePending(i)} />
          ))}
        </ul>
      )}
    </div>
  )
}

function PendingRow({ pending, onRemove }: { pending: PendingFile; onRemove: () => void }) {
  const { file, originalSize } = pending
  const [preview, setPreview] = useState<string>()

  useEffect(() => {
    if (!file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    // Syncing with an external resource (object URL) that must be revoked on cleanup.
    // oxlint-disable-next-line react/set-state-in-effect
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <FileRow
      name={file.name}
      size={file.size}
      thumb={preview}
      note={originalSize > file.size ? `Reduced from ${formatFileSize(originalSize)}` : 'Ready to add'}
      action={
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Don't add ${file.name}`}
          className="rounded-lg p-2 text-ink-subtle hover:bg-surface hover:text-ink"
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </button>
      }
    />
  )
}

function FileRow(props: {
  name: string
  size: number
  thumb?: string
  note?: string
  dimmed?: boolean
  action: ReactNode
}) {
  return (
    <li className={`flex items-center gap-3 rounded-lg bg-surface-muted p-2 pr-1 ${props.dimmed ? 'opacity-60' : ''}`}>
      {props.thumb ? (
        <img src={props.thumb} alt="" className="size-12 shrink-0 rounded-md border border-line object-cover" />
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-subtle">
          <FileText size={20} strokeWidth={1.5} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${props.dimmed ? 'line-through' : ''}`}>{props.name}</p>
        <p className="font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
          {props.size > 0 && formatFileSize(props.size)}
          {props.size > 0 && props.note && ' · '}
          {props.note}
        </p>
      </div>
      {props.action}
    </li>
  )
}
