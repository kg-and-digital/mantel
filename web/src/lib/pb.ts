import PocketBase from 'pocketbase'

// Same origin in dev (Vite proxy) and production (served by PocketBase).
export const pb = new PocketBase('/')
pb.autoCancellation(false)
