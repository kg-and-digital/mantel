import { describe, expect, it } from 'vitest'
import { entryFacts } from './facts'
import type { Contact } from './types'

const base = { cost: 0, done_by: '' as const, details: null }
const contact = { id: 'c1', business_name: 'Warmhome Heating Ltd' } as Contact

describe('entryFacts', () => {
  it('is empty for a bare record', () => {
    expect(entryFacts(base)).toEqual([])
  })

  it('shows cost and the contact as who did it, linking to them', () => {
    expect(entryFacts({ ...base, cost: 95, done_by: 'someone', expand: { contact } })).toEqual([
      { label: 'Cost', value: '£95.00', mono: true },
      { label: 'Done by', value: 'Warmhome Heating Ltd', to: '/contacts/c1' },
    ])
    expect(entryFacts({ ...base, expand: { contact } })).toEqual([
      { label: 'Done by', value: 'Warmhome Heating Ltd', to: '/contacts/c1' },
    ])
  })

  it('says who did it without a contact', () => {
    expect(entryFacts({ ...base, done_by: 'me' })).toEqual([{ label: 'Done by', value: 'I did it' }])
    expect(entryFacts({ ...base, done_by: 'someone' })).toEqual([{ label: 'Done by', value: 'Someone else' }])
  })

  it('shows a guarantee date', () => {
    expect(entryFacts({ ...base, details: { guarantee_until: '2031-02-01' } })).toEqual([
      { label: 'Guarantee until', value: '01 FEB 2031', mono: true },
    ])
  })
})
