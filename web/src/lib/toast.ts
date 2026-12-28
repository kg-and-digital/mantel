import { createContext, useContext } from 'react'

export const ToastContext = createContext<(message: string) => void>(() => {})

/** Show a short, calm confirmation message. */
export function useToast() {
  return useContext(ToastContext)
}
