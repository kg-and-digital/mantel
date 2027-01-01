import { useId, useState, type KeyboardEvent } from 'react'
import { CONTACT_LIMITS, checkContact, contactDraft, useSaveContact, type ContactDraft } from '../lib/contacts'
import { useHouse } from '../lib/house'
import type { Contact } from '../lib/types'

const inputClass =
  'mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none'
const labelClass = 'block text-sm font-medium'

/**
 * Add or edit a contact. Not a <form>: it also opens inside the record form, and forms can't nest,
 * so Enter in a field saves the contact here rather than submitting the record.
 */
export function ContactForm({
  contact,
  initialName = '',
  onDone,
}: {
  contact?: Contact
  initialName?: string
  onDone: (saved?: Contact) => void
}) {
  const id = useId()
  const house = useHouse()
  const save = useSaveContact()
  const [draft, setDraft] = useState(contactDraft(contact ?? { business_name: initialName }))
  const [problem, setProblem] = useState<{ field: keyof ContactDraft | 'form'; message: string }>()

  async function submit() {
    const checked = checkContact(draft)
    if ('field' in checked) {
      setProblem(checked)
      document.getElementById(`${id}-${checked.field}`)?.focus()
      return
    }
    setProblem(undefined)
    if (!house.data) return
    try {
      onDone(await save.mutateAsync({ id: contact?.id, house: house.data.id, values: checked.values }))
    } catch {
      setProblem({ field: 'form', message: "We couldn't save this contact just now. Try again in a moment." })
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault()
      void submit()
    }
  }

  function field(
    key: keyof ContactDraft,
    label: string,
    props: { type?: string; inputMode?: 'tel' | 'email' | 'url'; autoComplete?: string; maxLength?: number; placeholder?: string } = {},
  ) {
    const error = problem?.field === key ? problem.message : undefined
    return (
      <div>
        <label htmlFor={`${id}-${key}`} className={labelClass}>
          {label}
        </label>
        <input
          id={`${id}-${key}`}
          value={draft[key]}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-${key}-error` : undefined}
          className={inputClass}
          {...props}
        />
        {error && (
          <p id={`${id}-${key}-error`} className="mt-1.5 text-sm text-alteration-fg">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div
      role="group"
      aria-label={contact ? 'Edit contact' : 'New contact'}
      onKeyDown={onKeyDown}
      className="space-y-4 rounded-xl border border-line bg-surface p-4 md:p-5"
    >
      {field('business_name', 'Business name', { maxLength: CONTACT_LIMITS.name, autoComplete: 'organization' })}
      <p className="text-sm text-ink-subtle">The rest is optional.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('contact_name', 'Contact name', { maxLength: CONTACT_LIMITS.name, autoComplete: 'off' })}
        {field('phone', 'Phone', { type: 'tel', inputMode: 'tel', maxLength: CONTACT_LIMITS.phone, autoComplete: 'off' })}
        {field('email', 'Email', { type: 'email', inputMode: 'email', autoComplete: 'off' })}
        {field('website', 'Website', { inputMode: 'url', autoComplete: 'off', placeholder: 'example.co.uk' })}
      </div>
      <div>
        <label htmlFor={`${id}-address`} className={labelClass}>
          Address
        </label>
        <textarea
          id={`${id}-address`}
          rows={3}
          maxLength={CONTACT_LIMITS.address}
          value={draft.address}
          onChange={(e) => setDraft({ ...draft, address: e.target.value })}
          className={`${inputClass} leading-relaxed`}
        />
      </div>

      {problem?.field === 'form' && (
        <p role="alert" className="text-sm text-alteration-fg">
          {problem.message}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={save.isPending || !house.data}
          className="rounded-lg bg-button px-4 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
        >
          {save.isPending ? 'Saving...' : contact ? 'Save changes' : 'Save contact'}
        </button>
        <button
          type="button"
          onClick={() => onDone()}
          className="rounded-lg px-4 py-2.5 text-sm text-ink-muted hover:bg-surface-muted"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
