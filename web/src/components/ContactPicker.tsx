import { Plus, X } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { hasContactNamed, matchContacts, useContacts } from '../lib/contacts'
import { ContactForm } from './ContactForm'

const MAX_SHOWN = 8

/**
 * Type to find a contact; pick one, or add a new one without leaving the form.
 * value is the chosen contact's id ('' for none).
 */
export function ContactPicker({ value, onChange }: { value: string; onChange: (contactId: string) => void }) {
  const id = useId()
  const contacts = useContacts()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [adding, setAdding] = useState<string | null>(null) // the new contact's starting name

  const all = contacts.data ?? []
  const selected = all.find((c) => c.id === value)
  const typed = query.trim()
  const matches = matchContacts(all, query).slice(0, MAX_SHOWN)
  // Options: matching contacts, then "Add …" unless the typed name already exists.
  const canAdd = !hasContactNamed(all, typed)
  const count = matches.length + (canAdd ? 1 : 0)
  const current = Math.min(active, count - 1) // the list can shrink as you type

  function choose(index: number) {
    if (index < matches.length) {
      onChange(matches[index].id)
      setQuery('')
    } else {
      setAdding(typed)
    }
    setOpen(false)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((current + step + count) % count)
    } else if (e.key === 'Enter') {
      e.preventDefault() // never submits the record from here
      if (open && count > 0) choose(current)
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      setOpen(false)
    }
  }

  if (adding !== null) {
    return (
      <div>
        <p className="text-sm font-medium">New contact</p>
        <div className="mt-1.5">
          <ContactForm
            initialName={adding}
            onDone={(saved) => {
              setAdding(null)
              if (saved) onChange(saved.id)
              setQuery('')
              requestAnimationFrame(() => input.current?.focus())
            }}
          />
        </div>
      </div>
    )
  }

  const listId = `${id}-list`
  const optionId = (i: number) => `${id}-option-${i}`

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="block text-sm font-medium">
        Contractor or supplier
      </label>
      <div className="relative mt-1.5">
        <input
          ref={input}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && count > 0 ? optionId(current) : undefined}
          autoComplete="off"
          placeholder="Search your contacts"
          value={selected ? selected.business_name : query}
          onChange={(e) => {
            if (selected) onChange('')
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-lg border border-line bg-surface py-2.5 pl-3 text-[0.9375rem] focus:border-accent focus:outline-none ${
            selected ? 'pr-10 font-medium' : 'pr-3'
          }`}
        />
        {selected && (
          <button
            type="button"
            onClick={() => {
              onChange('')
              input.current?.focus()
            }}
            aria-label={`Clear ${selected.business_name}`}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink"
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
      {selected && (selected.contact_name || selected.phone) && (
        <p className="mt-1.5 text-sm text-ink-muted">{[selected.contact_name, selected.phone].filter(Boolean).join(' · ')}</p>
      )}

      {open && !selected && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Contacts"
          // Keep focus in the input while choosing, so blur doesn't close the list first.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 z-30 mt-1 max-h-72 overflow-auto rounded-lg border border-line bg-surface py-1 shadow-md"
        >
          {contacts.isPending && <li className="px-3 py-2 text-sm text-ink-subtle">Opening your contacts...</li>}
          {matches.map((c, i) => (
            <li
              key={c.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === current}
              onClick={() => choose(i)}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3 py-2 ${i === current ? 'bg-surface-muted' : ''}`}
            >
              <span className="block text-[0.9375rem]">{c.business_name}</span>
              {c.contact_name && <span className="block text-sm text-ink-muted">{c.contact_name}</span>}
            </li>
          ))}
          {contacts.isSuccess && canAdd && (
            <li
              id={optionId(matches.length)}
              role="option"
              aria-selected={current === matches.length}
              onClick={() => choose(matches.length)}
              onMouseEnter={() => setActive(matches.length)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-[0.9375rem] font-medium ${
                current === matches.length ? 'bg-surface-muted' : ''
              } ${matches.length > 0 ? 'border-t border-line' : ''}`}
            >
              <Plus size={16} strokeWidth={1.5} aria-hidden className="text-accent" />
              {typed ? `Add “${typed}” as a new contact` : 'Add a new contact'}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
