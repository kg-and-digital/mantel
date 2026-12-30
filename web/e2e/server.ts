// Test server for Playwright: builds the app, starts a throwaway PocketBase that
// serves it, seeds the demo data, then signals readiness on READY_PORT.
// Data lives in web/.e2e-tmp and is replaced on every run.

import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'

export const E2E_PORT = 8099
export const READY_PORT = 8100

const webDir = resolve(import.meta.dirname, '..')
const pbDir = resolve(webDir, '../pocketbase')
// Fixed, gitignored folder, wiped at the start of each run (Playwright stops this
// process abruptly, so cleanup on exit can't be relied on).
const tmp = join(webDir, '.e2e-tmp')
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp)
const url = `http://127.0.0.1:${E2E_PORT}`

function run(cmd: string, args: string[], env: Record<string, string> = {}) {
  const result = spawnSync(cmd, args, { cwd: webDir, stdio: 'inherit', env: { ...process.env, ...env } })
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed`)
}

run('npx', ['vite', 'build', '--outDir', join(tmp, 'public'), '--emptyOutDir', '--logLevel', 'warn'])

// An admin account must exist, or PocketBase opens its first-run page in the
// developer's browser on every run. Random password: nobody needs to log in.
run(join(pbDir, 'pocketbase'), [
  'superuser',
  'upsert',
  'participant_admin@example.test',
  randomUUID(),
  `--dir=${join(tmp, 'data')}`,
  `--migrationsDir=${join(pbDir, 'pb_migrations')}`,
])

const pocketbase = spawn(
  join(pbDir, 'pocketbase'),
  [
    'serve',
    '--dev', // rate limits off: the tests sign in far faster than any person
    `--http=127.0.0.1:${E2E_PORT}`,
    `--dir=${join(tmp, 'data')}`,
    `--publicDir=${join(tmp, 'public')}`,
    `--migrationsDir=${join(pbDir, 'pb_migrations')}`,
    `--hooksDir=${join(pbDir, 'pb_hooks')}`,
  ],
  { stdio: 'ignore' },
)

function shutdown() {
  pocketbase.kill()
  rmSync(tmp, { recursive: true, force: true })
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

for (let i = 0; ; i++) {
  try {
    if ((await fetch(`${url}/api/health`)).ok) break
  } catch {
    if (i > 100) throw new Error('PocketBase did not start')
  }
  await new Promise((r) => setTimeout(r, 100))
}

run('node', ['scripts/seed.ts'], { PB_URL: url })

createServer((_, res) => res.end('ready')).listen(READY_PORT, '127.0.0.1')
