import { describe, expect, it } from 'vitest'
import { WHOLE_HOUSE, entryFilter } from './filters'

describe('entryFilter', () => {
  it('is empty with no filters', () => {
    expect(entryFilter({})).toBe('')
    expect(entryFilter({ q: '   ' })).toBe('')
  })

  it('searches title, notes and the contact', () => {
    expect(entryFilter({ q: 'boiler' })).toBe(
      '(title ~ "boiler" || notes ~ "boiler" || contact.business_name ~ "boiler" || contact.contact_name ~ "boiler")',
    )
  })

  it("filters to one contact's records", () => {
    expect(entryFilter({ contact: 'c1' })).toBe('contact = "c1"')
  })

  it('combines filters with AND', () => {
    expect(entryFilter({ category: 'project', space: 'abc123' })).toBe('category = "project" && space = "abc123"')
  })

  it('filters to records with no space for the whole house', () => {
    expect(entryFilter({ space: WHOLE_HOUSE })).toBe('space = ""')
  })

  it('escapes quotes so a search cannot change the filter', () => {
    const f = entryFilter({ q: 'x" || house != "' })
    expect(f).not.toContain('x" ||')
    expect(f).toContain('x\\" ||')
  })
})
