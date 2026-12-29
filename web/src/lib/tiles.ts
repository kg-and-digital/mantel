// "What are you logging?" Spec: foundations/add-flow-spec.md.
// Data has three categories (maintenance, project, note) plus a routine flag.
// Tiles are friendly starting points that preset those; fields follow the category.

import type { Category, DoneBy, Entry, EntryDetails } from './types'

export type TileField = 'routine' | 'doneBy' | 'contractor' | 'cost' | 'guarantee'

export const CATEGORY_FIELDS: Record<Category, TileField[]> = {
  maintenance: ['routine', 'doneBy', 'contractor', 'cost', 'guarantee'],
  project: ['doneBy', 'contractor', 'cost', 'guarantee'],
  note: [],
}

export type TileId = 'routine' | 'repair' | 'project' | 'note'

export interface Tile {
  id: TileId
  category: Category
  /** Routine flag the tile starts with (maintenance only). */
  routine: boolean
  label: string
  hint: string
  placeholder: string
}

export const TILES: Tile[] = [
  {
    id: 'routine',
    category: 'maintenance',
    routine: true,
    label: 'Routine maintenance',
    hint: 'Services and regular upkeep',
    placeholder: 'e.g. Annual boiler service',
  },
  {
    id: 'repair',
    category: 'maintenance',
    routine: false,
    label: 'Repair or fix',
    hint: 'Something broken, put right',
    placeholder: 'e.g. Leaking kitchen tap',
  },
  {
    id: 'project',
    category: 'project',
    routine: false,
    label: 'Project',
    hint: 'Improvements, alterations, extensions',
    placeholder: 'e.g. New kitchen fitted',
  },
  {
    id: 'note',
    category: 'note',
    routine: false,
    label: 'Note',
    hint: 'Something noticed, or to remember',
    placeholder: 'e.g. Damp patch by the loft hatch',
  },
]

export function tileById(id: string | null | undefined): Tile | undefined {
  return TILES.find((t) => t.id === id)
}

/** The tile an existing entry opens in. */
export function tileForEntry(e: Pick<Entry, 'category' | 'routine'>): Tile {
  if (e.category === 'maintenance') return tileById(e.routine ? 'routine' : 'repair')!
  return tileById(e.category)!
}

/** Everything the form can hold, whichever tile is showing. */
export interface FormValues {
  routine: boolean
  doneBy: '' | DoneBy
  contractor: string
  cost: number | null
  guaranteeUntil: string // YYYY-MM-DD or ''
}

/**
 * The category-specific part of an entry to save. Fields the category doesn't
 * show are cleared, so changing tile mid-form never saves hidden values.
 */
export function tileValues(category: Category, v: FormValues) {
  const has = (f: TileField) => CATEGORY_FIELDS[category].includes(f)
  const contractorShown = has('contractor') && v.doneBy !== 'me'
  const details: EntryDetails = {}
  if (has('guarantee') && v.guaranteeUntil) details.guarantee_until = v.guaranteeUntil
  return {
    category,
    routine: has('routine') && v.routine,
    done_by: has('doneBy') ? v.doneBy : '',
    contractor_name: contractorShown ? v.contractor.trim() : '',
    cost: has('cost') ? v.cost : null,
    details: Object.keys(details).length > 0 ? details : null,
  }
}
