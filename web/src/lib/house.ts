import { useQuery } from '@tanstack/react-query'
import { pb } from './pb'
import type { House } from './types'

/** The signed-in user's house (one per user in the MVP; created on signup). */
export function useHouse() {
  return useQuery({
    queryKey: ['house'],
    queryFn: () => pb.collection('houses').getFirstListItem<House>('', { sort: 'created' }),
  })
}
