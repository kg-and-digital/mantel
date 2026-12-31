import { Link } from 'react-router'
import { fileUrl, useFileToken } from '../lib/attachments'
import { formatCost, formatStamp } from '../lib/format'
import type { Entry } from '../lib/types'
import { CategoryBadge } from './CategoryBadge'

export function EntryCard({ entry }: { entry: Entry }) {
  const token = useFileToken()
  const space = entry.expand?.space?.name
  const photo = entry.expand?.attachments_via_entry?.find((a) => a.file_type === 'image')

  return (
    <Link
      to={`/entries/${entry.id}`}
      className="flex gap-4 rounded-xl border border-line bg-surface p-4 hover:border-line-strong md:p-5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-semibold">{entry.title}</h3>
          {entry.cost > 0 && (
            <span className="shrink-0 font-mono text-xs tracking-wider tabular-nums text-ink-muted">
              {formatCost(entry.cost)}
            </span>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="font-mono text-xs uppercase tracking-wider tabular-nums text-ink-subtle">
            {formatStamp(entry.entry_date)}
          </span>
          <CategoryBadge category={entry.category} />
          {space && <span className="text-sm text-ink-muted">{space}</span>}
        </div>
      </div>
      {photo && token.data && (
        <img
          src={fileUrl(photo, token.data, '400x300')}
          alt=""
          loading="lazy"
          className="aspect-[4/3] w-20 shrink-0 self-start rounded-md border border-line object-cover md:w-24"
        />
      )}
    </Link>
  )
}
