import { beforeAll, describe, expect, it, vi } from 'vitest'

// The browser SDK store re-parses localStorage on every `record` read, so
// useUser's snapshot must be cached or React re-renders forever.
const storage = new Map<string, string>()
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  },
})

let auth: typeof import('./auth')
let pb: typeof import('./pb').pb

beforeAll(async () => {
  auth = await import('./auth')
  pb = (await import('./pb')).pb
})

// Unsigned JWT with exp in 2100, enough for authStore.isValid.
const payload = btoa(JSON.stringify({ exp: 4102444800, type: 'auth' }))
const token = `e30.${payload}.sig`

describe('getUserSnapshot', () => {
  it('returns null when signed out', () => {
    expect(auth.getUserSnapshot()).toBeNull()
  })

  it('returns the same object on repeated reads while signed in', () => {
    pb.authStore.save(token, { id: 'u1', collectionId: 'c', collectionName: 'users' })
    const first = auth.getUserSnapshot()
    expect(first?.id).toBe('u1')
    expect(auth.getUserSnapshot()).toBe(first)
  })

  it('updates after logout', () => {
    pb.authStore.clear()
    expect(auth.getUserSnapshot()).toBeNull()
  })
})
