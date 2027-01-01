// With MANTEL_ORIGIN_SECRET set, only requests carrying it (added by Cloudflare) get through;
// Railway's health check is the one exception. Starts its own throwaway PocketBase with a secret.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const PB_DIR = resolve(import.meta.dirname, '../../pocketbase')
const PORT = 8093
const URL = `http://127.0.0.1:${PORT}`
const SECRET = randomBytes(32).toString('hex')

let server: ChildProcess
let dataDir: string

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'mantel-pb-origin-'))
  // An admin account must exist, or PocketBase opens its first-run page in the browser.
  spawnSync(join(PB_DIR, 'pocketbase'), [
    'superuser',
    'upsert',
    'participant_admin@example.test',
    randomUUID(),
    `--dir=${dataDir}`,
    `--migrationsDir=${join(PB_DIR, 'pb_migrations')}`,
  ])
  server = spawn(
    join(PB_DIR, 'pocketbase'),
    [
      'serve',
      `--http=127.0.0.1:${PORT}`,
      `--dir=${dataDir}`,
      `--migrationsDir=${join(PB_DIR, 'pb_migrations')}`,
      `--hooksDir=${join(PB_DIR, 'pb_hooks')}`,
    ],
    { stdio: 'ignore', env: { ...process.env, MANTEL_ORIGIN_SECRET: SECRET } },
  )
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${URL}/api/health`)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('PocketBase did not start')
})

afterAll(() => {
  server?.kill()
  if (dataDir) rmSync(dataDir, { recursive: true, force: true })
})

const get = (path: string, secret?: string) =>
  fetch(`${URL}${path}`, { headers: secret === undefined ? {} : { 'X-Mantel-Origin': secret } })

describe('origin secret (only through Cloudflare)', () => {
  it('refuses requests without the secret, or with the wrong one, everywhere', async () => {
    for (const path of ['/', '/_/', '/api/collections/users/auth-methods', '/api/collections/entries/records', '/api/files/token']) {
      for (const secret of [undefined, '', 'wrong', SECRET.slice(0, -1)]) {
        const res = await get(path, secret)
        expect(res.status, `${path} with ${secret === undefined ? 'no' : 'a wrong'} secret`).toBe(403)
      }
    }
    const res = await get('/api/collections/users/auth-methods')
    expect(await res.json()).toMatchObject({ message: 'Use the Mantel address.' })
    const login = await fetch(`${URL}/api/collections/users/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: 'participant_001@example.test', password: 'x' }),
    })
    expect(login.status).toBe(403)
  })

  it('lets requests with the secret through to the usual checks', async () => {
    expect((await get('/_/', SECRET)).status).toBe(200)
    expect((await get('/api/collections/users/auth-methods', SECRET)).status).toBe(200)
    expect((await get('/api/collections/entries/records', SECRET)).status).toBe(401) // then the login check
  })

  it("keeps Railway's health check working without it", async () => {
    expect((await get('/api/health')).status).toBe(200)
  })
})
