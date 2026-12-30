import type { RecordModel } from 'pocketbase'

export type Category = 'maintenance' | 'project' | 'note'
export type SpaceType = 'room' | 'system'
export type DoneBy = 'me' | 'someone'

/** Tile-specific values stored in entries.details (all optional). */
export interface EntryDetails {
  guarantee_until?: string // YYYY-MM-DD
}

export interface House extends RecordModel {
  user: string
  name: string
  address: string
}

export interface Space extends RecordModel {
  house: string
  name: string
  type: SpaceType
}

export interface Entry extends RecordModel {
  house: string
  space: string
  title: string
  entry_date: string
  category: Category
  notes: string
  cost: number // PocketBase stores "no cost" as 0
  contractor_name: string
  routine: boolean
  done_by: '' | DoneBy
  details: EntryDetails | null
  expand?: { space?: Space; attachments_via_entry?: Attachment[] }
}

export type ItemKind = 'appliance' | 'finish' | 'document' | 'measurement'

/** A thing the house has. details holds kind-specific values (see lib/things.ts). */
export interface Item extends RecordModel {
  house: string
  space: string // '' = whole house
  kind: ItemKind
  name: string
  details: Record<string, string | number> | null
  notes: string
  expand?: { space?: Space }
}

export interface Attachment extends RecordModel {
  entry: string // '' when it belongs to a thing
  item: string // '' when it belongs to a record
  file: string
  file_name: string
  file_type: 'image' | 'pdf' | 'other'
  file_size: number
}
