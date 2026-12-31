import { describe, expect, it } from 'vitest'
import { homeDetails, homeDraft, type HomeDraft } from './home'

const draft = (patch: Partial<HomeDraft>): HomeDraft => ({
  name: 'Willow Cottage',
  property_type: '',
  year_built: '',
  moved_in: '',
  address: '',
  uprn: '',
  ...patch,
})

describe('homeDetails', () => {
  it('needs only a name', () => {
    expect(homeDetails(draft({ name: ' ' }))).toMatchObject({ errors: { name: expect.any(String) } })
    expect(homeDetails(draft({}))).toEqual({
      details: { name: 'Willow Cottage', property_type: '', year_built: null, moved_in: '', address: '', uprn: '' },
    })
  })

  it('checks year built, moved-in date and UPRN', () => {
    expect(homeDetails(draft({ year_built: '2031' }), 2026)).toMatchObject({ errors: { year_built: expect.any(String) } })
    expect(homeDetails(draft({ year_built: '30s' }), 2026)).toMatchObject({ errors: { year_built: expect.any(String) } })
    expect(homeDetails(draft({ moved_in: '1850-01-01' }))).toMatchObject({ errors: { moved_in: expect.any(String) } })
    expect(homeDetails(draft({ uprn: '12 345' })).details?.uprn).toBe('12345')
    expect(homeDetails(draft({ uprn: '1234567890123' }))).toMatchObject({ errors: { uprn: expect.any(String) } })
  })

  it('saves the moved-in date as a PocketBase date', () => {
    expect(homeDetails(draft({ year_built: '1934', moved_in: '2023-06-16' })).details).toMatchObject({
      year_built: 1934,
      moved_in: '2023-06-16 00:00:00.000Z',
    })
  })

  it('starts the setup form empty rather than with the placeholder name', () => {
    expect(homeDraft({ name: 'My House' } as never).name).toBe('')
  })
})
