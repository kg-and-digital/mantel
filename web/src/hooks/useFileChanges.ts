import { useState } from 'react'
import { deleteAttachment, uploadAttachment } from '../lib/attachments'
import { checkFile, type PendingFile } from '../lib/files'
import { shrinkImage } from '../lib/images'

/**
 * Files picked and removed on a form, applied after the record or thing is saved.
 * Photos are resized as they're picked; unsupported files are explained.
 */
export function useFileChanges() {
  const [pending, setPending] = useState<PendingFile[]>([])
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([])
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [progress, setProgress] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(0)

  async function addFiles(files: File[]) {
    setPreparing((n) => n + 1)
    const nextRejected: typeof rejected = []
    const accepted: PendingFile[] = []
    // One at a time: decoding several full-size photos at once can exhaust phone memory.
    for (const original of files) {
      const file = await shrinkImage(original)
      const reason = checkFile(file)
      if (reason) nextRejected.push({ name: original.name, reason })
      else accepted.push({ file, originalSize: original.size })
    }
    setRejected(nextRejected)
    setPending((p) => [...p, ...accepted])
    setPreparing((n) => n - 1)
  }

  function toggleRemoved(id: string) {
    setRemoved((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /** Delete removed files, then upload new ones one at a time. Returns how many failed. */
  async function apply(owner: { entry: string } | { item: string }) {
    let failed = 0
    for (const id of removed) {
      try {
        await deleteAttachment(id)
      } catch {
        failed++
      }
    }
    for (const [i, { file }] of pending.entries()) {
      setProgress(`Adding files ${i + 1} of ${pending.length}...`)
      try {
        await uploadAttachment(owner, file)
      } catch {
        failed++
      }
    }
    setProgress(null)
    return failed
  }

  return {
    pending,
    rejected,
    removed,
    progress,
    preparing: preparing > 0,
    hasChanges: removed.size > 0 || pending.length > 0,
    addFiles,
    toggleRemoved,
    removePending: (index: number) => setPending((p) => p.filter((_, i) => i !== index)),
    apply,
  }
}

/** "· 1 file needs another try", or '' when every file went through. */
export function failedFilesNote(failed: number) {
  return failed === 1 ? ' · 1 file needs another try' : failed > 1 ? ` · ${failed} files need another try` : ''
}
