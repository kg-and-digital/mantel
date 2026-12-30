// Dates are stored as calendar days at UTC midnight ("2026-10-14 00:00:00.000Z").
// They are read and written as plain strings so no timezone shift can move a day.

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function parts(date: string) {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number)
  return { y, m, d }
}

/** Not a "YYYY-MM-DD…" date we can format: shown as stored rather than breaking the page. */
const unreadable = (date: string) => !/^\d{4}-(0[1-9]|1[0-2])-\d{2}/.test(String(date))

/** "2026-10-04…" → "04 OCT 2026" (archival stamp, set in mono) */
export function formatStamp(date: string) {
  if (unreadable(date)) return String(date)
  const { y, m, d } = parts(date)
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1].slice(0, 3).toUpperCase()} ${y}`
}

/** "2026-10-04…" → "4 Oct 2026" (inline prose, e.g. toasts) */
export function formatShortDate(date: string) {
  if (unreadable(date)) return String(date)
  const { y, m, d } = parts(date)
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`
}

/** "2026-10" → "October 2026" */
export function formatMonth(monthKey: string) {
  const { y, m } = parts(`${monthKey}-01`)
  return `${MONTHS[m - 1]} ${y}`
}

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })

/** 450 → "£450.00" */
export function formatCost(amount: number) {
  return gbp.format(amount)
}

/** Today's calendar date in the user's own timezone, as "YYYY-MM-DD". */
export function todayISO(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

/** "2026-10-14" → PocketBase date value */
export function toPbDate(iso: string) {
  return `${iso} 00:00:00.000Z`
}

/** PocketBase date value → "2026-10-14" (for <input type="date">) */
export function fromPbDate(pbDate: string) {
  return pbDate.slice(0, 10)
}

/**
 * Parse a typed cost such as "450", "£1,250.50" or "".
 * Returns null for empty, NaN for anything that isn't a non-negative amount.
 */
export function parseCost(input: string): number | null {
  const cleaned = input.replace(/[£,\s]/g, '')
  if (cleaned === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN
  return Number(cleaned)
}

/** 2_516_582 → "2.4 MB" */
export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
