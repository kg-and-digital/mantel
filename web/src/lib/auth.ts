import { useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { pb } from './pb'

function readUser() {
  return pb.authStore.isValid ? pb.authStore.record : null
}

// The SDK's LocalAuthStore re-parses localStorage on every `record` read, so
// cache it: useSyncExternalStore needs a stable snapshot between changes.
// Registered at import, before any React subscriber, so it updates first.
let currentUser = readUser()
pb.authStore.onChange(() => {
  currentUser = readUser()
})

function subscribe(onChange: () => void) {
  return pb.authStore.onChange(onChange)
}

export function getUserSnapshot() {
  return currentUser
}

/** The signed-in user record, or null. Re-renders on login/logout. */
export function useUser() {
  return useSyncExternalStore(subscribe, getUserSnapshot)
}

/** Confirm a stored session is still accepted by the server; clear it if not. */
export async function refreshSession() {
  if (!pb.authStore.isValid) return
  try {
    await pb.collection('users').authRefresh()
  } catch {
    pb.authStore.clear()
  }
}

/** Log out and forget everything cached for this account. */
export function useLogOut() {
  const queryClient = useQueryClient()
  return () => {
    pb.authStore.clear()
    queryClient.clear()
  }
}
