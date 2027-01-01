import { ChevronRight, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ContactForm } from '../components/ContactForm'
import { matchContacts, useContacts } from '../lib/contacts'
import { useToast } from '../lib/toast'

/** The tradespeople and suppliers this house uses, by name, with a search. */
export function ContactsPage() {
  const contacts = useContacts()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')

  const all = contacts.data ?? []
  const shown = matchContacts(all, query)

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 md:pt-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">Contacts</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">Tradespeople and suppliers who work on your home.</p>
        </div>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface-muted"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            Add contact
          </button>
        )}
      </div>

      {adding && (
        <div className="mt-6">
          <ContactForm
            onDone={(saved) => {
              setAdding(false)
              if (saved) toast(`${saved.business_name} added to your contacts`)
            }}
          />
        </div>
      )}

      {contacts.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your contacts...</p>}
      {contacts.isError && (
        <p className="mt-10 text-sm text-ink-muted">We couldn't open your contacts just now. Try refreshing in a moment.</p>
      )}

      {contacts.isSuccess && all.length === 0 && !adding && (
        <div className="mt-8 rounded-xl border border-line bg-surface p-5 md:p-8">
          <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
            No contacts yet. Add the people you call for the boiler, the roof or the garden, or add them as you log work.
          </p>
        </div>
      )}

      {all.length > 0 && (
        <>
          <div className="relative mt-8">
            <Search
              size={18}
              strokeWidth={1.5}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              aria-label="Search contacts"
              placeholder="Search contacts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-3 text-[0.9375rem] focus:border-accent focus:outline-none"
            />
          </div>
          {shown.length === 0 ? (
            <p className="mt-6 text-sm text-ink-muted">No contacts match “{query.trim()}”.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
              {shown.map((c) => {
                const line = [c.contact_name, c.phone].filter(Boolean).join(' · ')
                return (
                  <li key={c.id}>
                    <Link to={`/contacts/${c.id}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-muted md:px-5">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{c.business_name}</span>
                        {line && <span className="mt-0.5 block text-sm text-ink-muted">{line}</span>}
                      </span>
                      <ChevronRight size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-subtle" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </main>
  )
}
