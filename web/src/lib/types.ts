import type { RecordModel } from 'pocketbase'

export type Category = 'maintenance' | 'project' | 'note'
export type SpaceType = 'room' | 'system'
export type DoneBy = 'me' | 'someone'

/** Tile-specific values stored in entries.details (all optional). */
export interface EntryDetails {
  guarantee_until?: string // YYYY-MM-DD
}

export type PropertyType =
  | 'detached'
  | 'semi_detached'
  | 'terraced'
  | 'end_terrace'
  | 'bungalow'
  | 'flat'
  | 'maisonette'
  | 'other'

export interface House extends RecordModel {
  user: string
  name: string
  address: string
  property_type: '' | PropertyType
  year_built: number // 0 = not given
  moved_in: string // PocketBase date, '' = not given
  uprn: string
  setup_complete: boolean
}

export interface Space extends RecordModel {
  house: string
  name: string
  type: SpaceType
  // Rooms only. Sizes in metres; 0 = not given.
  length: number
  width: number
  height: number
}

export interface Entry extends RecordModel {
  house: string
  space: string
  title: string
  entry_date: string
  category: Category
  notes: string
  cost: number // PocketBase stores "no cost" as 0
  contact: string // '' = none
  routine: boolean
  done_by: '' | DoneBy
  details: EntryDetails | null
  expand?: { space?: Space; contact?: Contact; attachments_via_entry?: Attachment[] }
}

/** A contractor or supplier the house uses. Only the business name is required. */
export interface Contact extends RecordModel {
  house: string
  business_name: string
  contact_name: string
  address: string
  phone: string
  email: string
  website: string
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
