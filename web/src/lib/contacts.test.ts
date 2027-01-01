import { describe, expect, it } from 'vitest'
import { checkContact, contactDraft, hasContactNamed, matchContacts, normaliseWebsite, telHref, websiteLabel } from './contacts'
import type { Contact } from './types'

const contact = (business_name: string, contact_name = '') => ({ id: business_name, business_name, contact_name }) as Contact

describe('checkContact', () => {
  it('needs only a business name, and trims everything', () => {
    expect(checkContact(contactDraft({ business_name: '  Warmhome Heating  ' }))).toEqual({
      values: contactDraft({ business_name: 'Warmhome Heating' }),
    })
    expect(checkContact(contactDraft({ business_name: '   ' }))).toMatchObject({ field: 'business_name' })
  })

  it('checks the optional details only when given', () => {
    const name = { business_name: 'x' }
    expect(checkContact(contactDraft({ ...name, phone: '+44 (0)1632 960000' }))).toHaveProperty('values')
    expect(checkContact(contactDraft({ ...name, phone: 'call me' }))).toMatchObject({ field: 'phone' })
    expect(checkContact(contactDraft({ ...name, email: 'office@example.test' }))).toHaveProperty('values')
    expect(checkContact(contactDraft({ ...name, email: 'office@' }))).toMatchObject({ field: 'email' })
    expect(checkContact(contactDraft({ ...name, website: 'not a site' }))).toMatchObject({ field: 'website' })
  })

  it('saves a website with https://', () => {
    const checked = checkContact(contactDraft({ business_name: 'x', website: 'example.co.uk' }))
    expect(checked).toEqual({ values: contactDraft({ business_name: 'x', website: 'https://example.co.uk' }) })
  })
})

describe('websites and phones', () => {
  it('adds https:// and refuses things that are not websites', () => {
    expect(normaliseWebsite('')).toBe('')
    expect(normaliseWebsite('www.example.co.uk/')).toBe('https://www.example.co.uk')
    expect(normaliseWebsite('http://example.test/contact')).toBe('http://example.test/contact')
    expect(normaliseWebsite('example')).toBeNull()
    expect(normaliseWebsite('two words.com')).toBeNull()
  })

  it('shows a website as people say it', () => {
    expect(websiteLabel('https://www.example.co.uk/')).toBe('example.co.uk')
  })

  it('makes a dialable tel: link', () => {
    expect(telHref('+44 (0)1632 960-000')).toBe('tel:+441632960000')
    expect(telHref('01632 960000')).toBe('tel:01632960000')
  })
})

describe('matchContacts', () => {
  const all = [contact('Brightwire Electrical', 'Sam'), contact('Northgate Builders'), contact('The Wire Shop'), contact('Wireless Alarms')]

  it('finds by business or contact name, names starting with the search first', () => {
    expect(matchContacts(all, 'wire').map((c) => c.business_name)).toEqual(['Wireless Alarms', 'Brightwire Electrical', 'The Wire Shop'])
    expect(matchContacts(all, 'WIRE S').map((c) => c.business_name)).toEqual(['The Wire Shop'])
    expect(matchContacts(all, 'build').map((c) => c.business_name)).toEqual(['Northgate Builders'])
    expect(matchContacts(all, 'sam').map((c) => c.business_name)).toEqual(['Brightwire Electrical'])
    expect(matchContacts(all, ' ')).toBe(all)
  })

  it('spots an existing name', () => {
    expect(hasContactNamed(all, ' northgate builders ')).toBe(true)
    expect(hasContactNamed(all, 'Northgate')).toBe(false)
  })
})
