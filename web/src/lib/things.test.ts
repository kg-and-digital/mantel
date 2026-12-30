import { describe, expect, it } from 'vitest'
import { HERE_KINDS, THING_KINDS, formValues, itemDetails, itemFacts, itemSummary, thingKind, visibleFields } from './things'

const appliance = thingKind('appliance')!
const finish = thingKind('finish')!
const document = thingKind('document')!

describe('kinds', () => {
  it('defines appliance, finish, document and measurement', () => {
    expect(THING_KINDS.map((k) => k.kind)).toEqual(['appliance', 'finish', 'document', 'measurement'])
    expect(HERE_KINDS.map((k) => k.kind)).not.toContain('measurement')
    expect(thingKind('room')).toBeUndefined()
  })

  it('reveals paint finish and tile size only for that material', () => {
    const keys = (v: Record<string, string>) => visibleFields(finish, v).map((f) => f.key)
    expect(keys({})).not.toContain('finish_type')
    expect(keys({ material: 'paint' })).toContain('finish_type')
    expect(keys({ material: 'paint' })).not.toContain('size')
    expect(keys({ material: 'tile' })).toContain('size')
  })
})

describe('itemDetails', () => {
  it('keeps filled fields, trimmed, with money as a number', () => {
    expect(itemDetails(appliance, { make: ' Example Heat ', model: '', price: '£1,250.50', warranty_until: '2031-03-03' })).toEqual({
      details: { make: 'Example Heat', price: 1250.5, warranty_until: '2031-03-03' },
    })
  })

  it('drops fields hidden by the current choice', () => {
    expect(itemDetails(finish, { material: 'tile', finish_type: 'gloss', size: '30×60 cm' })).toEqual({
      details: { material: 'tile', size: '30×60 cm' },
    })
  })

  it('is null when nothing is filled', () => {
    expect(itemDetails(document, { reference: '  ' })).toEqual({ details: null })
  })

  it('explains a price that is not an amount', () => {
    expect(itemDetails(appliance, { price: 'about £400' })).toEqual({
      error: 'Enter the price as a number, like 450 or 450.00.',
      field: 'price',
    })
  })

  it('refuses prices over £10,000,000 and dates outside 1900 to 2100', () => {
    expect(itemDetails(appliance, { price: '10000000.01' })).toMatchObject({ field: 'price' })
    expect(itemDetails(appliance, { warranty_until: '2101-01-01' })).toMatchObject({ field: 'warranty_until' })
    expect(itemDetails(document, { issued_on: '1899-12-31' })).toMatchObject({ field: 'issued_on' })
  })

  it('round-trips through form values', () => {
    expect(formValues({ price: 95, make: 'Example Heat' })).toEqual({ price: '95.00', make: 'Example Heat' })
  })
})

describe('display', () => {
  it('lists facts with dates as stamps, money in pounds and choices by label', () => {
    expect(itemFacts({ kind: 'document', details: { doc_kind: 'certificate', expires_on: '2027-10-14', reference: 'GS-1' } })).toEqual([
      { label: 'Kind', value: 'Certificate', mono: false },
      { label: 'Reference', value: 'GS-1', mono: true },
      { label: 'Expires on', value: '14 OCT 2027', mono: true },
    ])
  })

  it('summarises each kind in one line', () => {
    expect(itemSummary({ kind: 'appliance', details: { make: 'Example Heat', model: 'EH-30', warranty_until: '2031-03-03' } })).toBe(
      'Example Heat EH-30 · Warranty to 03 MAR 2031',
    )
    expect(itemSummary({ kind: 'finish', details: { material: 'paint', colour: 'Setting Plaster', finish_type: 'eggshell', brand: 'Demo Paints' } })).toBe(
      'Setting Plaster · Eggshell · Demo Paints',
    )
    expect(itemSummary({ kind: 'document', details: { doc_kind: 'certificate', expires_on: '2027-10-14' } })).toBe(
      'Certificate · Expires 14 OCT 2027',
    )
    expect(itemSummary({ kind: 'document', details: null })).toBe('')
  })
})
