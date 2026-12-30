// Measurements: a kind of thing (lib/things.ts) whose details are sizes.
// Stored as { width?, height?, depth? | length?, unit } in the unit entered; never converted.

import { LIMITS } from './limits'

export type Unit = 'cm' | 'mm' | 'm' | 'in'
export type Third = 'depth' | 'length'

export const UNITS: { value: Unit; label: string }[] = [
  { value: 'cm', label: 'cm' },
  { value: 'mm', label: 'mm' },
  { value: 'm', label: 'm' },
  { value: 'in', label: 'in' },
]

export const THIRDS: { value: Third; label: string }[] = [
  { value: 'depth', label: 'Depth' },
  { value: 'length', label: 'Length' },
]

/** What the form edits: sizes as typed, plus which third dimension and the unit. */
export interface Dimensions {
  width: string
  height: string
  third: string
  thirdKind: Third
  unit: Unit
}

type Details = Record<string, string | number> | null | undefined

export function dimensionsFrom(details: Details): Dimensions {
  const d = details ?? {}
  const thirdKind: Third = d.length !== undefined && d.depth === undefined ? 'length' : 'depth'
  const text = (v: string | number | undefined) => (v === undefined ? '' : String(v))
  const unit = UNITS.some((u) => u.value === d.unit) ? (d.unit as Unit) : 'cm'
  return { width: text(d.width), height: text(d.height), third: text(d[thirdKind]), thirdKind, unit }
}

/** The details to save, or an error for the field to fix. At least one size is needed. */
export function measurementDetails(dims: Dimensions) {
  const details: Record<string, string | number> = {}
  const sizes: [string, string][] = [
    ['width', dims.width],
    ['height', dims.height],
    [dims.thirdKind, dims.third],
  ]
  for (const [key, raw] of sizes) {
    const v = raw.replace(/[,\s]/g, '')
    if (!v) continue
    const n = Number(v)
    const field = key === dims.thirdKind ? 'third' : key
    if (!/^\d*\.?\d+$/.test(v) || !(n > 0)) return { error: 'Enter sizes as numbers, like 184 or 60.5.', field }
    if (n > LIMITS.maxSize) return { error: 'Sizes go up to 100,000. Check the number and unit.', field }
    details[key] = n
  }
  if (Object.keys(details).length === 0) return { error: 'Add at least one size.', field: 'width' }
  details.unit = dims.unit
  return { details }
}

const LETTERS = { width: 'W', height: 'H', depth: 'D', length: 'L' } as const
const NAMES = { width: 'Width', height: 'Height', depth: 'Depth', length: 'Length' } as const
const KEYS = ['width', 'height', 'depth', 'length'] as const

function unitOf(d: NonNullable<Details>) {
  return UNITS.some((u) => u.value === d.unit) ? String(d.unit) : 'cm'
}

/** One line for lists, e.g. "W 60 × H 184 × D 62 cm". */
export function formatDimensions(details: Details): string {
  const d = details ?? {}
  const parts = KEYS.filter((k) => typeof d[k] === 'number').map((k) => `${LETTERS[k]} ${d[k]}`)
  return parts.length > 0 ? `${parts.join(' × ')} ${unitOf(d)}` : ''
}

/** Facts for a measurement's page, e.g. { label: 'Width', value: '60 cm' }. */
export function dimensionFacts(details: Details) {
  const d = details ?? {}
  return KEYS.filter((k) => typeof d[k] === 'number').map((k) => ({
    label: NAMES[k],
    value: `${d[k]} ${unitOf(d)}`,
    mono: true,
  }))
}
