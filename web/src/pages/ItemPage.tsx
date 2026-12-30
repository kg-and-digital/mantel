import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AttachmentGallery } from '../components/AttachmentGallery'
import { NotesText } from '../components/NotesText'
import { useItemAttachments } from '../lib/attachments'
import { useDeleteItem, useItem } from '../lib/items'
import { itemFacts, thingKind } from '../lib/things'
import { useToast } from '../lib/toast'

/** A thing the house has: its facts, notes and files. */
export function ItemPage() {
  const { id } = useParams()
  const item = useItem(id)
  const attachments = useItemAttachments(id)
  const remove = useDeleteItem()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  const spaceId = item.data?.space
  const tab = item.data?.kind === 'measurement' ? '?tab=measurements' : ''
  const backTo = `/spaces/${spaceId || 'whole-house'}${tab}`
  const backLabel = item.data?.expand?.space?.name ?? 'Whole house'

  async function onDelete() {
    if (!id) return
    setDeleteError(false)
    try {
      await remove.mutateAsync(id)
      toast('Removed')
      navigate(backTo, { replace: true })
    } catch {
      setDeleteError(true)
    }
  }

  const facts = item.data ? itemFacts(item.data) : []

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {item.data ? backLabel : 'Spaces'}
      </Link>

      {item.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {item.isError && <p className="mt-10 text-sm text-ink-muted">We couldn't find this. It may have been removed.</p>}

      {item.data && (
        <article className="mt-4">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
            {thingKind(item.data.kind)?.label} · {backLabel}
          </p>
          <h1 className="mt-1 font-display text-3xl leading-tight tracking-tight md:text-4xl">{item.data.name}</h1>

          {facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface p-4 md:p-5">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{f.label}</dt>
                  <dd className={`mt-1 ${f.mono ? 'font-mono tabular-nums' : ''}`}>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {item.data.notes && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Notes</h2>
              <div className="mt-3">
                <NotesText text={item.data.notes} />
              </div>
            </section>
          )}

          <AttachmentGallery attachments={attachments.data ?? []} />

          <div className="mt-10 border-t border-line pt-6">
            {!confirming ? (
              <div className="flex gap-3">
                <Link
                  to={`/things/${item.data.id}/edit`}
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
                  Remove {item.data.name} and its attached files?
                </p>
                {deleteError && (
                  <p role="alert" className="mt-2 text-sm text-alteration-fg">
                    We couldn't remove this just now. Try again in a moment.
                  </p>
                )}
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={remove.isPending}
                    className="rounded-lg bg-alteration-fg px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70"
                  >
                    {remove.isPending ? 'Removing...' : 'Remove'}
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
