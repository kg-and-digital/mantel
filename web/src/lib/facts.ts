import { formatCost, formatStamp } from './format'
import type { Entry } from './types'

export interface Fact {
  label: string
  value: string
  mono?: boolean
}

/** The key facts shown on an entry's page, in display order; empty ones are left out. */
export function entryFacts(e: Pick<Entry, 'cost' | 'contractor_name' | 'done_by' | 'details'>): Fact[] {
  const facts: Fact[] = []
  if (e.cost > 0) facts.push({ label: 'Cost', value: formatCost(e.cost), mono: true })

  const doneBy = e.done_by === 'me' ? 'I did it' : e.contractor_name || (e.done_by === 'someone' ? 'Someone else' : '')
  if (doneBy) facts.push({ label: 'Done by', value: doneBy })

  const d = e.details ?? {}
  if (d.guarantee_until) facts.push({ label: 'Guarantee until', value: formatStamp(d.guarantee_until), mono: true })
  return facts
}
