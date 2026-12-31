// Home setup and room details: suggestions, and room sizes in metres (feet in brackets).
// Spec: foundations/home-setup-spec.md

import type { PropertyType, Space } from './types'

export const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: 'detached', label: 'Detached' },
  { value: 'semi_detached', label: 'Semi-detached' },
  { value: 'terraced', label: 'Terraced' },
  { value: 'end_terrace', label: 'End terrace' },
  { value: 'bungalow', label: 'Bungalow' },
  { value: 'flat', label: 'Flat' },
  { value: 'maisonette', label: 'Maisonette' },
  { value: 'other', label: 'Other' },
]

/** Rooms offered during setup, in groups. Bedrooms and bathrooms are counted instead (see roomNames). */
export const ROOM_GROUPS: { title: string; rooms: string[] }[] = [
  { title: 'Living and utility spaces', rooms: ['Kitchen', 'Hallway','Living room', 'Dining room', 'Utility room', 'Conservatory'] },
  { title: 'Outside and storage', rooms: ['Garden', 'Garage', 'Loft', 'Shed'] },
]

export const SYSTEM_SUGGESTIONS = [
  'Heating & Gas',
  'Plumbing & Water',
  'Electrical',
  'Roof & exterior',
  'Ventilation & Air',
  'Security & alarms',
  'Technical',
]

/** "Bedroom" for one, "Bedroom 1", "Bedroom 2"… for more. */
export function numbered(base: string, count: number): string[] {
  if (count <= 0) return []
  if (count === 1) return [base]
  return Array.from({ length: count }, (_, i) => `${base} ${i + 1}`)
}

/** Every room name chosen in setup, in a sensible order, without duplicates (case-insensitive). */
export function roomNames(picked: string[], bedrooms: number, bathrooms: number, custom: string[]): string[] {
  const names = [...numbered('Bedroom', bedrooms), ...numbered('Bathroom', bathrooms), ...picked, ...custom]
  const seen = new Set<string>()
  return names
    .map((n) => n.trim())
    .filter((n) => {
      const key = n.toLowerCase()
      if (!n || seen.has(key)) return false
      seen.add(key)
      return true
    })
}

/**
 * "" when every space has a name and no two share one (ignoring case), otherwise a calm message.
 * `what` names the kind in the message ("rooms", or "spaces" when rooms and systems are checked together).
 */
export function roomNameProblem(names: string[], what = 'rooms'): string {
  if (names.some((n) => !n.trim())) return `Give every ${what === 'rooms' ? 'room' : 'one'} a name.`
  const seen = new Set<string>()
  for (const n of names) {
    const key = n.trim().toLowerCase()
    if (seen.has(key)) return `Two ${what} are called "${n.trim()}". Give one a different name.`
    seen.add(key)
  }
  return ''
}

/** A typed size in metres ("4.2", "4.25 m") as a number, '' → null, or NaN when it isn't one. */
export function parseMetres(input: string): number | null {
  const v = input.replace(/\s*m$/i, '').replace(/\s/g, '')
  if (!v) return null
  if (!/^\d*\.?\d{1,2}$/.test(v)) return NaN
  const n = Number(v)
  return n > 0 && n <= 100 ? n : NaN
}

/** 4.2 → 13′9″ (rounded to the nearest inch). */
export function feetAndInches(metres: number): string {
  const totalInches = Math.round(metres / 0.0254)
  return `${Math.floor(totalInches / 12)}′${totalInches % 12}″`
}

const m = (n: number) => n.toFixed(2)

/**
 * A room's size for its page, e.g. "4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²) · 2.40 m ceiling (7′10″)".
 * Parts that weren't given are left out; '' when nothing was.
 */
export function roomSummary(space: Pick<Space, 'length' | 'width' | 'height'>): string {
  const parts: string[] = []
  const { length, width, height } = space
  if (length > 0 && width > 0) {
    parts.push(`${m(length)} × ${m(width)} m (${feetAndInches(length)} × ${feetAndInches(width)})`)
    const area = length * width
    parts.push(`${area.toFixed(1)} m² (${Math.round(area * 10.7639)} ft²)`)
  } else if (length > 0 || width > 0) {
    const one = length || width
    parts.push(`${m(one)} m (${feetAndInches(one)})`)
  }
  if (height > 0) parts.push(`${m(height)} m ceiling (${feetAndInches(height)})`)
  return parts.join(' · ')
}

/** What the room details fields edit: sizes as typed. */
export interface RoomDraft {
  length: string
  width: string
  height: string
}

export const EMPTY_ROOM: RoomDraft = { length: '', width: '', height: '' }

export function roomDraft(space?: Pick<Space, 'length' | 'width' | 'height'>): RoomDraft {
  if (!space) return EMPTY_ROOM
  const text = (n: number) => (n > 0 ? String(n) : '')
  return { length: text(space.length), width: text(space.width), height: text(space.height) }
}

/** Details to save (0 = not given), or the first problem found. */
export function roomDetails(draft: RoomDraft) {
  const out = { length: 0, width: 0, height: 0 }
  for (const key of ['length', 'width', 'height'] as const) {
    const n = parseMetres(draft[key])
    if (Number.isNaN(n)) {
      return { error: 'Enter sizes in metres, like 4.2 or 3.65 (up to 100).', field: key }
    }
    out[key] = n ?? 0
  }
  return { details: out }
}
