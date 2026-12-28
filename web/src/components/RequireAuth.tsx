import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useUser } from '../lib/auth'

export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useUser()
  if (!user) return <Navigate to="/login" replace />
  return children
}
