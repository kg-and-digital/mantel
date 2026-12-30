import { describe, expect, it } from 'vitest'
import { dimensionFacts, dimensionsFrom, formatDimensions, measurementDetails, type Dimensions } from './measurements'
import { itemFacts, itemSummary } from './things'

const dims = (patch: Partial<Dimensions>): Dimensions => ({
  width: '',
  height: '',
  third: '',
  thirdKind: 'depth',
  unit: 'cm',
  ...patch,
})

describe('measurementDetails', () => {
  it('saves filled sizes as numbers with the unit', () => {
    expect(measurementDetails(dims({ width: '60', height: ' 184 ', third: '62.5' }))).toEqual({
      details: { width: 60, height: 184, depth: 62.5, unit: 'cm' },
    })
  })

  it('stores the third size as length when switched', () => {
    expect(measurementDetails(dims({ width: '70', third: '1,700', thirdKind: 'length', unit: 'mm' }))).toEqual({
      details: { width: 70, length: 1700, unit: 'mm' },
    })
  })

  it('needs at least one size', () => {
    expect(measurementDetails(dims({}))).toEqual({ error: 'Add at least one size.', field: 'width' })
  })

  it('rejects sizes that are not positive numbers, naming the field', () => {
    expect(measurementDetails(dims({ height: '6ft' }))).toMatchObject({ field: 'height' })
    expect(measurementDetails(dims({ third: '0' }))).toMatchObject({ field: 'third' })
    expect(measurementDetails(dims({ width: '-5' }))).toMatchObject({ field: 'width' })
  })
})

describe('dimensionsFrom', () => {
  it('round-trips stored details, including a length', () => {
    expect(dimensionsFrom({ width: 70, length: 170, unit: 'in' })).toEqual(
      dims({ width: '70', third: '170', thirdKind: 'length', unit: 'in' }),
    )
  })

  it('defaults to depth and cm for a new measurement', () => {
    expect(dimensionsFrom(null)).toEqual(dims({}))
  })
})

describe('display', () => {
  it('labels each size so partial measurements stay clear', () => {
    expect(formatDimensions({ width: 60, height: 184, depth: 62, unit: 'cm' })).toBe('W 60 × H 184 × D 62 cm')
    expect(formatDimensions({ length: 3.2, unit: 'm' })).toBe('L 3.2 m')
    expect(formatDimensions(null)).toBe('')
  })

  it('gives facts and a summary through the things helpers', () => {
    const item = { kind: 'measurement' as const, details: { width: 120, height: 105, unit: 'cm' } }
    expect(itemSummary(item)).toBe('W 120 × H 105 cm')
    expect(itemFacts(item)).toEqual(dimensionFacts(item.details))
    expect(itemFacts(item).map((f) => `${f.label} ${f.value}`)).toEqual(['Width 120 cm', 'Height 105 cm'])
  })
})

describe('limits', () => {
  it('refuses sizes over 100,000', () => {
    expect(measurementDetails(dims({ width: '100001' }))).toMatchObject({ field: 'width', error: expect.stringMatching(/100,000/) })
  })
})
