import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import type { Contact } from './types'

/** What the contact form holds and saves. Everything but the business name is optional. */
export interface ContactDraft {
  business_name: string
  contact_name: string
  address: string
  phone: string
  email: string
  website: string
}

export const CONTACT_LIMITS = { name: 200, address: 500, phone: 40 }

export function contactDraft(c?: Partial<ContactDraft>): ContactDraft {
  return {
    business_name: c?.business_name ?? '',
    contact_name: c?.contact_name ?? '',
    address: c?.address ?? '',
    phone: c?.phone ?? '',
    email: c?.email ?? '',
    website: c?.website ?? '',
  }
}

/** "example.co.uk" → "https://example.co.uk"; null if it doesn't look like a website. */
export function normaliseWebsite(input: string): string | null {
  const text = input.trim()
  if (!text) return ''
  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(withScheme)
    if (!url.hostname.includes('.') || /\s/.test(text)) return null
    return url.href.replace(/\/$/, '')
  } catch {
    return null
  }
}

/** A website as people say it: no https://, no trailing slash. */
export function websiteLabel(url: string) {
  return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '')
}

/** A tel: link that works from a number written with spaces or brackets. */
export function telHref(phone: string) {
  return `tel:${phone.replace(/\(0\)/g, '').replace(/[^\d+]/g, '')}`
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^[0-9+() .-]+$/

/** Trimmed values ready to save, or the first problem (field and message). */
export function checkContact(d: ContactDraft): { values: ContactDraft } | { field: keyof ContactDraft; message: string } {
  const v = contactDraft({
    business_name: d.business_name.trim(),
    contact_name: d.contact_name.trim(),
    address: d.address.trim(),
    phone: d.phone.trim(),
    email: d.email.trim(),
    website: d.website.trim(),
  })
  if (!v.business_name) return { field: 'business_name', message: 'Add the business name, like Warmhome Heating.' }
  if (v.business_name.length > CONTACT_LIMITS.name) return { field: 'business_name', message: 'Keep the name under 200 characters.' }
  if (v.contact_name.length > CONTACT_LIMITS.name) return { field: 'contact_name', message: 'Keep the name under 200 characters.' }
  if (v.phone && (!PHONE.test(v.phone) || v.phone.length > CONTACT_LIMITS.phone)) {
    return { field: 'phone', message: 'Use numbers, spaces and + ( ) - only.' }
  }
  if (v.email && !EMAIL.test(v.email)) return { field: 'email', message: 'Check the email address, like name@example.co.uk.' }
  const website = normaliseWebsite(v.website)
  if (website === null) return { field: 'website', message: 'Check the website, like example.co.uk.' }
  return { values: { ...v, website } }
}

/** Contacts whose business or contact name contains the search, business names starting with it first. */
export function matchContacts(contacts: Contact[], query: string): Contact[] {
  const q = query.trim().toLowerCase()
  if (!q) return contacts
  const hits = contacts.filter((c) => `${c.business_name}\n${c.contact_name}`.toLowerCase().includes(q))
  const starts = (c: Contact) => (c.business_name.toLowerCase().startsWith(q) ? 0 : 1)
  return hits.sort((a, b) => starts(a) - starts(b))
}

/** True if a contact already has this business name (ignoring case and spaces at the ends). */
export function hasContactNamed(contacts: Contact[], name: string) {
  const n = name.trim().toLowerCase()
  return contacts.some((c) => c.business_name.trim().toLowerCase() === n)
}

// A house has tens of contacts, not thousands: load them all, sorted, and search in the browser.
export function useContacts() {
  return useQuery({
    queryKey: ['contacts'],
    queryFn: () => pb.collection('contacts').getFullList<Contact>({ sort: 'business_name' }),
  })
}

export function useContact(id: string | undefined) {
  return useQuery({
    queryKey: ['contacts', 'one', id],
    enabled: !!id,
    queryFn: () => pb.collection('contacts').getOne<Contact>(id!),
  })
}

export function useSaveContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, house, values }: { id?: string; house: string; values: ContactDraft }) =>
      id
        ? pb.collection('contacts').update<Contact>(id, values)
        : pb.collection('contacts').create<Contact>({ ...values, house }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['contacts'] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }), // expanded names
      ]),
  })
}

export function useDeleteContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => pb.collection('contacts').delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ['contacts', 'one', id] })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['contacts'] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }), // records it did are unlinked
      ])
    },
  })
}
