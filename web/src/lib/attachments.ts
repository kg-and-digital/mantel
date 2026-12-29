import { useQuery } from '@tanstack/react-query'
import { fileKind } from './files'
import { pb } from './pb'
import type { Attachment } from './types'

/** Short-lived token for protected files (PocketBase default: 180 s), refreshed before expiry. */
export function useFileToken() {
  return useQuery({
    queryKey: ['fileToken'],
    queryFn: () => pb.files.getToken(),
    staleTime: 90_000,
    refetchInterval: 120_000,
  })
}

export function fileUrl(attachment: Attachment, token: string, thumb?: string) {
  return pb.files.getURL(attachment, attachment.file, { token, ...(thumb ? { thumb } : {}) })
}

export function useAttachments(entryId: string | undefined) {
  return useQuery({
    queryKey: ['attachments', entryId],
    enabled: !!entryId,
    queryFn: () =>
      pb.collection('attachments').getFullList<Attachment>({
        filter: pb.filter('entry = {:entryId}', { entryId }),
        sort: 'created',
      }),
  })
}

export function uploadAttachment(entryId: string, file: File) {
  const form = new FormData()
  form.append('entry', entryId)
  form.append('file', file)
  form.append('file_name', file.name)
  form.append('file_type', fileKind(file.type))
  form.append('file_size', String(file.size))
  return pb.collection('attachments').create<Attachment>(form)
}

export function deleteAttachment(id: string) {
  return pb.collection('attachments').delete(id)
}
