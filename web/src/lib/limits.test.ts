import { describe, expect, it } from 'vitest'
import { detailDateProblem, isDateBetween, latestRecordDate, recordDateProblem } from './limits'

describe('dates', () => {
  it('accepts only real dates in range', () => {
    expect(isDateBetween('2026-02-28', '1900-01-01', '2100-12-31')).toBe(true)
    expect(isDateBetween('2026-02-30', '1900-01-01', '2100-12-31')).toBe(false)
    expect(isDateBetween('0026-10-14', '1900-01-01', '2100-12-31')).toBe(false)
    expect(isDateBetween('banana', '1900-01-01', '2100-12-31')).toBe(false)
  })

  it('lets records go back to 1900 and about a year ahead', () => {
    expect(latestRecordDate(new Date('2026-12-30T12:00:00Z'))).toBe('2027-12-31')
    expect(recordDateProblem('1900-01-01')).toBe('')
    expect(recordDateProblem('1899-12-31')).not.toBe('')
    expect(recordDateProblem('2099-01-01')).not.toBe('')
  })

  it('lets warranty and expiry dates run to 2100', () => {
    expect(detailDateProblem('2051-10-14')).toBe('')
    expect(detailDateProblem('2101-01-01')).not.toBe('')
  })
})
