import { Check } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext } from '../lib/toast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null)

  const show = useCallback((message: string) => setToast({ message, key: Date.now() }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <div
            key={toast.key}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm shadow-xs"
          >
            <Check size={16} strokeWidth={1.5} className="text-sage" aria-hidden />
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
