import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import { entryFilter, type EntryFilters } from './filters'
import { costTotals } from './timeline'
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['entries'] }),
  })
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => pb.collection('entries').delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ['entries', 'one', id] })
      queryClient.removeQueries({ queryKey: ['attachments', id] })
      return queryClient.invalidateQueries({ queryKey: ['entries'] }) // timeline, spend, counts
    },
  })
}

/** Spend totals (this year, all time) over entries with a logged cost. */
export function useSpend(filters: EntryFilters = {}) {
  return useQuery({
    queryKey: ['entries', 'spend', filters],
    queryFn: async () => {
      const base = entryFilter(filters)
      const rows = await pb.collection('entries').getFullList<Pick<Entry, 'cost' | 'entry_date'>>({
        fields: 'cost,entry_date',
        filter: base ? `(${base}) && cost > 0` : 'cost > 0',
      })
      return { count: rows.length, ...costTotals(rows, new Date().getFullYear()) }
    },
  })
}

/** Number of entries per space id. */
export function useSpaceCounts() {
  return useQuery({
    queryKey: ['entries', 'spaceCounts'],
    queryFn: async () => {
      const rows = await pb.collection('entries').getFullList<Pick<Entry, 'space'>>({ fields: 'space', filter: 'space != ""' })
      const counts = new Map<string, number>()
      for (const { space } of rows) counts.set(space, (counts.get(space) ?? 0) + 1)
      return counts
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
