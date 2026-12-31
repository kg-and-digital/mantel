// Home setup and room details: suggestions, floors, and room sizes in metres (feet in brackets).
// Spec: foundations/home-setup-spec.md

import type { Floor, PropertyType, Space } from './types'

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

export const FLOORS: { value: Floor; label: string }[] = [
  { value: 'basement', label: 'Basement' },
  { value: 'ground', label: 'Ground' },
  { value: 'first', label: 'First' },
  { value: 'second', label: 'Second' },
  { value: 'third', label: 'Third' },
  { value: 'loft', label: 'Loft' },
  { value: 'outside', label: 'Outside' },
]

/** Rooms offered during setup, in groups. Bedrooms and bathrooms are counted instead (see roomNames). */
export const ROOM_GROUPS: { title: string; rooms: string[] }[] = [
  { title: 'Living spaces', rooms: ['Kitchen', 'Living room', 'Dining room', 'Utility room', 'Study', 'Conservatory'] },
  { title: 'Bathrooms and WCs', rooms: ['En-suite', 'WC'] },
  { title: 'Hallways and stairs', rooms: ['Hallway', 'Landing', 'Stairs'] },
  { title: 'Outside and storage', rooms: ['Garden', 'Garage', 'Loft', 'Shed', 'Driveway'] },
]

export const SYSTEM_SUGGESTIONS = [
  'Heating',
  'Hot water',
  'Plumbing',
  'Electrical',
  'Roof & exterior',
  'Drainage',
  'Ventilation',
  'Solar',
  'Security & alarms',
  'Broadband',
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
 * A room's floor and size for its page, e.g. "Ground floor · 4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²)".
 * Parts that weren't given are left out; '' when nothing was.
 */
export function roomSummary(space: Pick<Space, 'floor' | 'length' | 'width' | 'height'>): string {
  const parts: string[] = []
  const floor = FLOORS.find((f) => f.value === space.floor)
  if (floor) parts.push(floor.value === 'outside' || floor.value === 'loft' ? floor.label : `${floor.label} floor`)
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
  floor: '' | Floor
  length: string
  width: string
  height: string
}

export const EMPTY_ROOM: RoomDraft = { floor: '', length: '', width: '', height: '' }

export function roomDraft(space?: Pick<Space, 'floor' | 'length' | 'width' | 'height'>): RoomDraft {
  if (!space) return EMPTY_ROOM
  const text = (n: number) => (n > 0 ? String(n) : '')
  return { floor: space.floor, length: text(space.length), width: text(space.width), height: text(space.height) }
}

/** Details to save (0 = not given), or the first problem found. */
export function roomDetails(draft: RoomDraft) {
  const out = { floor: draft.floor, length: 0, width: 0, height: 0 }
  for (const key of ['length', 'width', 'height'] as const) {
    const n = parseMetres(draft[key])
    if (Number.isNaN(n)) {
      return { error: 'Enter sizes in metres, like 4.2 or 3.65 (up to 100).', field: key }
    }
    out[key] = n ?? 0
  }
  return { details: out }
}
