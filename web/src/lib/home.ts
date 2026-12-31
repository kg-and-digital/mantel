// The home details form (setup step 1 and Edit home details).

import type { HouseDetails } from './house'
import { isDateBetween, LIMITS, latestRecordDate } from './limits'
import { fromPbDate, toPbDate } from './format'
import type { House, PropertyType } from './types'

export interface HomeDraft {
  name: string
  property_type: '' | PropertyType
  year_built: string
  moved_in: string // YYYY-MM-DD or ''
  address: string
  uprn: string
}

export function homeDraft(house?: House): HomeDraft {
  return {
    name: house && house.name !== 'My House' ? house.name : '',
    property_type: house?.property_type ?? '',
    year_built: house?.year_built ? String(house.year_built) : '',
    moved_in: house?.moved_in ? fromPbDate(house.moved_in) : '',
    address: house?.address ?? '',
    uprn: house?.uprn ?? '',
  }
}

/** Details to save, or errors by field. Only the name is required. */
export function homeDetails(draft: HomeDraft, thisYear = new Date().getFullYear()) {
  const errors: Record<string, string> = {}
  const name = draft.name.trim()
  if (!name) errors.name = 'Give your home a name, like Willow Cottage or 12 Elm Road.'
  const year = draft.year_built.trim()
  if (year && !(/^\d{4}$/.test(year) && Number(year) >= 1000 && Number(year) <= thisYear)) {
    errors.year_built = `Enter a year like 1930, up to ${thisYear}. A rough guess is fine.`
  }
  if (draft.moved_in && !isDateBetween(draft.moved_in, LIMITS.earliestDate, latestRecordDate())) {
    errors.moved_in = 'Use a date from 1900 up to a year from today.'
  }
  const uprn = draft.uprn.replace(/\s/g, '')
  if (uprn && !/^\d{1,12}$/.test(uprn)) errors.uprn = 'A UPRN is a number of up to 12 digits.'
  if (Object.keys(errors).length > 0) return { errors }

  const details: HouseDetails = {
    name,
    property_type: draft.property_type,
    year_built: year ? Number(year) : null,
    moved_in: draft.moved_in ? toPbDate(draft.moved_in) : '',
    address: draft.address.trim(),
    uprn,
  }
  return { details }
}
