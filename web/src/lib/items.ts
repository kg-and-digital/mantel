import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from './pb'
import type { Item, ItemKind } from './types'

/** Things in one space, or in the whole house (space = ''), sorted by name. */
export function useItems(space: string) {
  return useQuery({
    queryKey: ['items', 'space', space],
    queryFn: () =>
      pb.collection('items').getFullList<Item>({ filter: pb.filter('space = {:space}', { space }), sort: 'name' }),
  })
}

export function useItem(id: string | undefined) {
  return useQuery({
    queryKey: ['items', 'one', id],
    enabled: !!id,
    queryFn: () => pb.collection('items').getOne<Item>(id!, { expand: 'space' }),
  })
}

export interface ItemInput {
  house: string
  space: string
  kind: ItemKind
  name: string
  details: Record<string, string | number> | null
  notes: string
}

export function useSaveItem(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ house, ...input }: ItemInput) =>
      id
        ? pb.collection('items').update<Item>(id, input, { expand: 'space' })
        : pb.collection('items').create<Item>({ ...input, house }, { expand: 'space' }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['items'] }),
        queryClient.invalidateQueries({ queryKey: ['totals'] }),
      ]),
  })
}

export function useDeleteItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => pb.collection('items').delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ['items', 'one', id] })
      queryClient.removeQueries({ queryKey: ['attachments', 'item', id] })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['items'] }),
        queryClient.invalidateQueries({ queryKey: ['totals'] }),
      ])
    },
  })
}
