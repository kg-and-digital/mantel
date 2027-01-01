import { formatCost, formatStamp } from './format'
import type { Entry } from './types'

export interface Fact {
  label: string
  value: string
  mono?: boolean
  to?: string // a page the value links to
}

/** The key facts shown on an entry's page, in display order; empty ones are left out. */
export function entryFacts(e: Pick<Entry, 'cost' | 'done_by' | 'details' | 'expand'>): Fact[] {
  const facts: Fact[] = []
  if (e.cost > 0) facts.push({ label: 'Cost', value: formatCost(e.cost), mono: true })

  const contact = e.done_by === 'me' ? undefined : e.expand?.contact
  if (contact) facts.push({ label: 'Done by', value: contact.business_name, to: `/contacts/${contact.id}` })
  else if (e.done_by) facts.push({ label: 'Done by', value: e.done_by === 'me' ? 'I did it' : 'Someone else' })

  const d = e.details ?? {}
  if (d.guarantee_until) facts.push({ label: 'Guarantee until', value: formatStamp(d.guarantee_until), mono: true })
  return facts
}
