import { describe, expect, it } from 'vitest'
import { countLabel } from './counts'

describe('countLabel', () => {
  it('names what a space holds', () => {
    expect(countLabel(0, 0)).toBe('Nothing yet')
    expect(countLabel(1, 0)).toBe('1 record')
    expect(countLabel(0, 2)).toBe('2 things')
    expect(countLabel(3, 1)).toBe('3 records · 1 thing')
    expect(countLabel(0, 0, 1)).toBe('1 measurement')
    expect(countLabel(2, 0, 5)).toBe('2 records · 5 measurements')
  })
})
