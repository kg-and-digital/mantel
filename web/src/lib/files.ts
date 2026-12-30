import { LIMITS } from './limits'
import type { Attachment } from './types'

// Must match the attachments.file field in pocketbase/pb_migrations.
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
export const MAX_FILE_SIZE = LIMITS.fileBytes

// What the picker offers: HEIC/HEIF too, since they are converted to JPEG where the browser can.
export const PICKER_ACCEPT = [...ACCEPTED_TYPES, "image/heic", "image/heif"].join(",")

/** A picked file, possibly resized; originalSize is what the user chose. */
export interface PendingFile {
  file: File
  originalSize: number
}

export function fileKind(mime: string): Attachment['file_type'] {
  if (mime.startsWith('image/')) return 'image'
  if (mime === 'application/pdf') return 'pdf'
  return 'other'
}

/** A calm reason this file can't be added, or null if it's fine. */
export function checkFile(file: { type: string; size: number }): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "This file type can't be added. Use JPG, PNG, WebP or PDF."
  if (file.size > MAX_FILE_SIZE) return 'This file is over 10 MB. Try a smaller copy.'
  return null
}
