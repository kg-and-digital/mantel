import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import type { Category, Entry, Space } from './types'

const PAGE_SIZE = 50

export function useSpaces() {
  return useQuery({
    queryKey: ['spaces'],
    queryFn: () => pb.collection('spaces').getFullList<Space>({ sort: 'name' }),
  })
}

export function useTimeline() {
  return useInfiniteQuery({
    queryKey: ['entries', 'timeline'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pb.collection('entries').getList<Entry>(pageParam, PAGE_SIZE, {
        sort: '-entry_date,-created',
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
      return queryClient.invalidateQueries({ queryKey: ['entries', 'timeline'] })
    },
  })
}
