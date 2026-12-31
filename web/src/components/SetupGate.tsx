import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useHouse } from '../lib/house'

/** Until a new home has been set up, everything except /setup leads there. */
export function SetupGate({ children }: { children: ReactNode }) {
  const house = useHouse()
  if (house.data && !house.data.setup_complete) return <Navigate to="/setup" replace />
  return children
}
