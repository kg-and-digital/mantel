// Limits the browser checks for friendly messages. The server enforces the same ones
// (pocketbase/pb_hooks/limits.js); limits.test.ts keeps the two in step.

export const LIMITS = {
  fileBytes: 10 * 1024 * 1024,
  accountBytes: 2 * 1024 * 1024 * 1024,
  maxCost: 10_000_000,
  maxSize: 100_000,
  text: 200,
  notes: 20_000,
  earliestDate: '1900-01-01',
  latestDetailDate: '2100-12-31',
  recordDaysAhead: 366,
}

/** The latest date a record itself may have: about a year from today. */
export function latestRecordDate(today = new Date()) {
  return new Date(today.getTime() + LIMITS.recordDaysAhead * 86_400_000).toISOString().slice(0, 10)
}

/** True for a real "YYYY-MM-DD" date between the bounds (inclusive). */
export function isDateBetween(value: string, earliest: string, latest: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(y, m - 1, d))
  const real = parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d
  return real && value >= earliest && value <= latest
}

/** A record's own date: from 1900 to a year ahead. "" when fine, otherwise a calm message. */
export function recordDateProblem(value: string) {
  return isDateBetween(value, LIMITS.earliestDate, latestRecordDate())
    ? ''
    : 'Use a date from 1900 up to a year from today.'
}

/** A warranty, guarantee or document date: 1900 to 2100. */
export function detailDateProblem(value: string) {
  return isDateBetween(value, LIMITS.earliestDate, LIMITS.latestDetailDate) ? '' : 'Use a date between 1900 and 2100.'
}
