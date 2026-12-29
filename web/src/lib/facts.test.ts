import { describe, expect, it } from 'vitest'
import { entryFacts } from './facts'

const base = { cost: 0, contractor_name: '', done_by: '' as const, details: null }

describe('entryFacts', () => {
  it('is empty for a bare record', () => {
    expect(entryFacts(base)).toEqual([])
  })

  it('shows cost and the contractor as who did it', () => {
    expect(entryFacts({ ...base, cost: 95, contractor_name: 'Warmhome Heating Ltd', done_by: 'someone' })).toEqual([
      { label: 'Cost', value: '£95.00', mono: true },
      { label: 'Done by', value: 'Warmhome Heating Ltd' },
    ])
  })

  it('says who did it without a contractor name', () => {
    expect(entryFacts({ ...base, done_by: 'me' })).toEqual([{ label: 'Done by', value: 'I did it' }])
    expect(entryFacts({ ...base, done_by: 'someone' })).toEqual([{ label: 'Done by', value: 'Someone else' }])
  })

  it('shows a guarantee date', () => {
    expect(entryFacts({ ...base, details: { guarantee_until: '2031-02-01' } })).toEqual([
      { label: 'Guarantee until', value: '01 FEB 2031', mono: true },
    ])
  })
})
