import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import { entryFilter, type EntryFilters } from './filters'
import type { Category, DoneBy, Entry, EntryDetails, Floor, Space, SpaceType } from './types'

const PAGE_SIZE = 50

export function useSpaces() {
  return useQuery({
    queryKey: ['spaces'],
    queryFn: () => pb.collection('spaces').getFullList<Space>({ sort: 'name' }),
  })
}

export function useTimeline(filters: EntryFilters = {}) {
  return useInfiniteQuery({
    queryKey: ['entries', 'timeline', filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pb.collection('entries').getList<Entry>(pageParam, PAGE_SIZE, {
        sort: '-entry_date,-created',
        filter: entryFilter(filters),
        expand: 'space,attachments_via_entry',
      }),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  })
}

export function useEntry(id: string | undefined) {
  return useQuery({
    queryKey: ['entries', 'one', id],
    enabled: !!id,
    queryFn: () => pb.collection('entries').getOne<Entry>(id!, { expand: 'space' }),
  })
}

export interface EntryInput {
  house: string
  space: string // '' for none
  title: string
  entry_date: string // PocketBase date value
  category: Category
  notes: string
  cost: number | null
  contractor_name: string
  routine: boolean
  done_by: '' | DoneBy
  details: EntryDetails | null
}

export function useSaveEntry(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ house, ...input }: EntryInput) => {
      const data = { ...input, cost: input.cost ?? 0 }
      return id
        ? pb.collection('entries').update<Entry>(id, data, { expand: 'space' })
        : pb.collection('entries').create<Entry>({ ...data, house }, { expand: 'space' })
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['entries'] }),
        queryClient.invalidateQueries({ queryKey: ['totals'] }),
      ]),
  })
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => pb.collection('entries').delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ['entries', 'one', id] })
      queryClient.removeQueries({ queryKey: ['attachments', id] })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['entries'] }),
        queryClient.invalidateQueries({ queryKey: ['totals'] }), // spend and counts
      ])
    },
  })
}

/** A room's floor and size in metres (0 = not given). Systems have none. */
export interface RoomDetails {
  floor: '' | Floor
  length: number
  width: number
  height: number
}

export const NO_ROOM_DETAILS: RoomDetails = { floor: '', length: 0, width: 0, height: 0 }

export function useSaveSpace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: { id?: string; house: string; name: string; type: SpaceType } & Partial<RoomDetails>) => {
      // Only rooms carry a floor and size, and an update sends just the details it was given.
      const details = input.type === 'room' ? pickDetails(input) : {}
      return id
        ? pb.collection('spaces').update<Space>(id, { name: input.name, ...details }) // type is fixed once created
        : pb.collection('spaces').create<Space>({ house: input.house, name: input.name, type: input.type, ...details })
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['spaces'] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }), // expanded space names
      ]),
  })
}

function pickDetails(input: Partial<RoomDetails>): Partial<RoomDetails> {
  const out: Partial<RoomDetails> = {}
  for (const key of ['floor', 'length', 'width', 'height'] as const) {
    if (input[key] !== undefined) (out as Record<string, unknown>)[key] = input[key]
  }
  return out
}
