import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import { entryFilter, type EntryFilters } from './filters'
import type { Category, DoneBy, Entry, EntryDetails, Space, SpaceType } from './types'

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

export function useSaveSpace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { id?: string; house: string; name: string; type: SpaceType }) =>
      input.id
        ? pb.collection('spaces').update<Space>(input.id, { name: input.name }) // type is fixed once created
        : pb.collection('spaces').create<Space>(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['spaces'] }),
        queryClient.invalidateQueries({ queryKey: ['entries'] }), // expanded space names
      ]),
  })
}
