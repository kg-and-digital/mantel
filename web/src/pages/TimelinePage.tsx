import { useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { useHouse } from '../lib/house'
import { pb } from '../lib/pb'

// Phase 1 placeholder: the real timeline arrives in Phase 2.
export function TimelinePage() {
  const house = useHouse()
  const queryClient = useQueryClient()

  function logOut() {
    pb.authStore.clear()
    queryClient.clear()
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-display text-3xl leading-tight tracking-tight">
          {house.data?.name ?? ' '}
        </h1>
        <button
          type="button"
          onClick={logOut}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
        >
          <LogOut size={16} strokeWidth={1.5} aria-hidden />
          Log out
        </button>
      </div>

      {house.isPending && <p className="mt-10 text-sm text-ink-subtle">Opening your logbook...</p>}
      {house.isError && (
        <p className="mt-10 text-sm text-ink-muted">
          We couldn't open your logbook just now. Try refreshing in a moment.
        </p>
      )}
      {house.isSuccess && (
        <div className="mt-10 rounded-xl border border-line bg-surface p-5 md:p-8">
          <p className="font-display text-2xl italic leading-tight">Your house record starts here.</p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
            Log a repair, paint shade, or manual whenever you're ready.
          </p>
        </div>
      )}
    </main>
  )
}
