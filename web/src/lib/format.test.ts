import { describe, expect, it } from 'vitest'
import { formatCost, formatMonth, formatShortDate, formatStamp, fromPbDate, parseCost, toPbDate, todayISO } from './format'

describe('dates', () => {
  it('formats archival stamps with padded day and upper-case month', () => {
    expect(formatStamp('2026-10-14 00:00:00.000Z')).toBe('14 OCT 2026')
    expect(formatStamp('2026-01-04')).toBe('04 JAN 2026')
    // Bad stored data is shown as it is, rather than breaking the page.
    expect(formatStamp('banana')).toBe('banana')
    expect(formatShortDate('2026-13-01')).toBe('2026-13-01')
  })

  it('formats short dates for prose', () => {
    expect(formatShortDate('2026-10-04 00:00:00.000Z')).toBe('4 Oct 2026')
  })

  it('formats month headings', () => {
    expect(formatMonth('2026-12')).toBe('December 2026')
  })

  it('round-trips PocketBase dates without timezone drift', () => {
    expect(toPbDate('2026-03-29')).toBe('2026-03-29 00:00:00.000Z')
    expect(fromPbDate(toPbDate('2026-03-29'))).toBe('2026-03-29')
  })

  it("uses the local calendar day for today", () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('costs', () => {
  it('formats GBP', () => {
    expect(formatCost(450)).toBe('£450.00')
    expect(formatCost(1250.5)).toBe('£1,250.50')
  })

  it('parses typed amounts', () => {
    expect(parseCost('')).toBeNull()
    expect(parseCost('  ')).toBeNull()
    expect(parseCost('450')).toBe(450)
    expect(parseCost('£1,250.50')).toBe(1250.5)
  })

  it('rejects things that are not amounts', () => {
    expect(parseCost('abc')).toBeNaN()
    expect(parseCost('-5')).toBeNaN()
    expect(parseCost('1.234')).toBeNaN()
  })
})
