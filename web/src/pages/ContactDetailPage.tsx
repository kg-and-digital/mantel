import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ContactForm } from '../components/ContactForm'
import { SpendSummary } from '../components/SpendSummary'
import { TimelineList } from '../components/TimelineList'
import { telHref, useContact, useDeleteContact, websiteLabel } from '../lib/contacts'
import { useToast } from '../lib/toast'
import type { Contact } from '../lib/types'

const linkClass = 'underline decoration-line-strong underline-offset-4 hover:decoration-ink'

/** A contact's details, then every record they did and what was spent with them. */
export function ContactDetailPage() {
  const { id } = useParams()
  const contact = useContact(id)
  const remove = useDeleteContact()
  const navigate = useNavigate()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  async function onDelete(c: Contact) {
    setDeleteError(false)
    try {
      await remove.mutateAsync(c.id)
      toast(`${c.business_name} removed`)
      navigate('/contacts', { replace: true })
    } catch {
      setDeleteError(true)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <Link to="/contacts" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        Contacts
      </Link>

      {contact.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your contacts...</p>}
      {contact.isError && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't find this contact. It may have been removed.</p>
      )}

      {contact.data && (
        <>
          <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight md:text-4xl">{contact.data.business_name}</h1>
          {contact.data.contact_name && <p className="mt-2 text-[0.9375rem] text-ink-muted">{contact.data.contact_name}</p>}

          {editing ? (
            <div className="mt-6">
              <ContactForm
                key={contact.data.updated}
                contact={contact.data}
                onDone={(saved) => {
                  setEditing(false)
                  if (saved) toast('Changes saved')
                }}
              />
            </div>
          ) : (
            <>
              <Details contact={contact.data} />
              <div className="mt-6">
                {!confirming ? (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-surface-muted"
                    >
                      <Pencil size={16} strokeWidth={1.5} aria-hidden />
                      Edit
                    </button>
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
                      Remove {contact.data.business_name} from your contacts?
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">Records of their work stay in your logbook, without their name.</p>
                    {deleteError && (
                      <p role="alert" className="mt-2 text-sm text-alteration-fg">
                        We couldn't remove this contact just now. Try again in a moment.
                      </p>
                    )}
                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => onDelete(contact.data)}
                        disabled={remove.isPending}
                        className="rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70"
                      >
                        {remove.isPending ? 'Removing...' : 'Remove contact'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(false)}
                        className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
                      >
                        Keep them
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <section className="mt-12 border-t border-line pt-8" aria-labelledby="their-work">
            <h2 id="their-work" className="font-display text-2xl tracking-tight">
              Their work
            </h2>
            <SpendSummary filters={{ contact: contact.data.id }} />
            <TimelineList
              filters={{ contact: contact.data.id }}
              empty={
                <p className="text-sm text-ink-muted">
                  Nothing logged with {contact.data.business_name} yet. Choose them as the contractor when you log work.
                </p>
              }
            />
          </section>
        </>
      )}
    </main>
  )
}

function Details({ contact: c }: { contact: Contact }) {
  const rows: { label: string; value: ReactNode }[] = []
  if (c.phone) rows.push({ label: 'Phone', value: <a href={telHref(c.phone)} className={`${linkClass} font-mono tabular-nums`}>{c.phone}</a> })
  if (c.email) rows.push({ label: 'Email', value: <a href={`mailto:${c.email}`} className={`${linkClass} break-all`}>{c.email}</a> })
  // Only web links: a website saved some other way (not through this form) is never made clickable as a script.
  if (c.website && /^https?:\/\//i.test(c.website)) {
    rows.push({
      label: 'Website',
      value: (
        <a href={c.website} target="_blank" rel="noopener noreferrer" className={`${linkClass} break-all`}>
          {websiteLabel(c.website)}
        </a>
      ),
    })
  }
  if (c.address) rows.push({ label: 'Address', value: <span className="whitespace-pre-line">{c.address}</span> })

  if (rows.length === 0) {
    return <p className="mt-6 text-sm text-ink-subtle">No phone, email, website or address yet.</p>
  }
  return (
    <dl className="mt-6 grid gap-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 md:p-5">
      {rows.map((r) => (
        <div key={r.label}>
          <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">{r.label}</dt>
          <dd className="mt-1">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}
