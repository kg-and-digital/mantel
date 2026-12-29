import { FileText } from 'lucide-react'
import { useState } from 'react'
import Lightbox from 'yet-another-react-lightbox'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import 'yet-another-react-lightbox/styles.css'
import { fileUrl, useFileToken } from '../lib/attachments'
import { formatFileSize } from '../lib/format'
import type { Attachment } from '../lib/types'

export function AttachmentGallery({ attachments }: { attachments: Attachment[] }) {
  const token = useFileToken()
  const [openIndex, setOpenIndex] = useState(-1)

  const images = attachments.filter((a) => a.file_type === 'image')
  const documents = attachments.filter((a) => a.file_type !== 'image')

  if (attachments.length === 0) return null
  if (!token.data) {
    return <p className="mt-8 text-sm text-ink-subtle">Opening attachments...</p>
  }
  const t = token.data

  return (
    <>
      {images.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Photos</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((a, i) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(i)}
                  aria-label={`Open ${a.file_name}`}
                  className="block w-full overflow-hidden rounded-md border border-line bg-surface-muted"
                >
                  <img
                    src={fileUrl(a, t, '400x300')}
                    alt={a.file_name}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover hover:opacity-90"
                  />
                </button>
              </li>
            ))}
          </ul>
          <Lightbox
            open={openIndex >= 0}
            index={openIndex}
            close={() => setOpenIndex(-1)}
            slides={images.map((a) => ({ src: fileUrl(a, t), alt: a.file_name }))}
            plugins={[Zoom]}
            styles={{ container: { backgroundColor: 'rgba(28, 25, 23, 0.95)' } }}
          />
        </section>
      )}

      {documents.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Documents</h2>
          <ul className="mt-3 space-y-2">
            {documents.map((a) => (
              <li key={a.id}>
                <a
                  href={fileUrl(a, t)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-3 rounded-lg bg-surface-muted px-3 py-3 hover:bg-line"
                >
                  <FileText size={20} strokeWidth={1.5} className="shrink-0 text-ink-subtle" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.file_name}</span>
                  {a.file_size > 0 && (
                    <span className="shrink-0 font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
                      {formatFileSize(a.file_size)}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
