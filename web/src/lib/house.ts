import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import type { House, PropertyType } from './types'

/** The signed-in user's house (one per user in the MVP; created on signup). */
export function useHouse() {
  return useQuery({
    queryKey: ['house'],
    queryFn: () => pb.collection('houses').getFirstListItem<House>('', { sort: 'created' }),
  })
}

export interface HouseDetails {
  name: string
  address: string
  property_type: '' | PropertyType
  year_built: number | null
  moved_in: string // PocketBase date or ''
  uprn: string
  setup_complete?: boolean
}

export function useSaveHouse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...details }: HouseDetails & { id: string }) =>
      pb.collection('houses').update<House>(id, { ...details, year_built: details.year_built ?? 0 }),
    onSuccess: (house) => queryClient.setQueryData(['house'], house),
  })
}
