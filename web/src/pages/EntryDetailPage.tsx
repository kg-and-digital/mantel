import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AttachmentGallery } from '../components/AttachmentGallery'
import { CategoryBadge } from '../components/CategoryBadge'
import { NotesText } from '../components/NotesText'
import { useToast } from '../lib/toast'
import { useAttachments } from '../lib/attachments'
import { useDeleteEntry, useEntry } from '../lib/entries'
import { entryFacts } from '../lib/facts'
import { formatStamp } from '../lib/format'

export function EntryDetailPage() {
  const { id } = useParams()
  const entry = useEntry(id)
  const attachments = useAttachments(id)
  const facts = entry.data ? entryFacts(entry.data) : []
  const remove = useDeleteEntry()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  async function onDelete() {
    if (!id) return
    setDeleteError(false)
    try {
      await remove.mutateAsync(id)
      toast('Record removed')
      navigate('/', { replace: true })
    } catch {
      setDeleteError(true)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        Timeline
      </Link>

      {entry.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {entry.isError && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't find this record. It may have been removed.</p>
      )}

      {entry.data && (
        <article className="mt-4">
          <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">{entry.data.title}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
              {formatStamp(entry.data.entry_date)}
            </span>
            <CategoryBadge category={entry.data.category} />
            {entry.data.routine && (
              <span className="rounded-full bg-brass-bg px-2.5 py-0.5 text-xs font-medium text-brass-fg">Routine</span>
            )}
            {entry.data.expand?.space && (
              <span className="text-sm text-ink-muted">{entry.data.expand.space.name}</span>
            )}
          </div>

          {facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface p-4 md:p-5">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{f.label}</dt>
                  <dd className={`mt-1 ${f.mono ? 'font-mono tabular-nums' : ''}`}>
                    {f.to ? (
                      <Link to={f.to} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                        {f.value}
                      </Link>
                    ) : (
                      f.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {entry.data.notes && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Notes</h2>
              <div className="mt-3">
                <NotesText text={entry.data.notes} />
              </div>
            </section>
          )}

          <AttachmentGallery attachments={attachments.data ?? []} />

          <div className="mt-10 border-t border-line pt-6">
            {!confirming ? (
              <div className="flex gap-3">
                <Link
                  to={`/entries/${entry.data.id}/edit`}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-surface-muted"
                >
                  <Pencil size={16} strokeWidth={1.5} aria-hidden />
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
                >
                  <Trash2 size={16} strokeWidth={1.5} aria-hidden />
                  Delete
                </button>
              </div>
            ) : (
              <div role="alertdialog" aria-labelledby="confirm-delete" className="rounded-xl border border-line bg-surface p-4 md:p-5">
                <p id="confirm-delete" className="font-medium">
                  Remove this record and its attached receipts?
                </p>
                {deleteError && (
                  <p role="alert" className="mt-2 text-sm text-alteration-fg">
                    We couldn't remove this record just now. Try again in a moment.
                  </p>
                )}
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={remove.isPending}
                    className="rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70"
                  >
                    {remove.isPending ? 'Removing...' : 'Remove record'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
                  >
                    Keep it
                  </button>
                </div>
              </div>
            )}
          </div>
        </article>
      )}
    </main>
  )
}
