import type { RecordModel } from 'pocketbase'

export type Category = 'maintenance' | 'repair' | 'improvement' | 'alteration' | 'other'
export type SpaceType = 'room' | 'system'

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
  expand?: { space?: Space; attachments_via_entry?: Attachment[] }
}

export interface Attachment extends RecordModel {
  entry: string
  file: string
  file_name: string
  file_type: 'image' | 'pdf' | 'other'
  file_size: number
}
