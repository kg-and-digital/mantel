// Checks that one user can never see or change another user's house records.
// Starts a throwaway PocketBase with the repo's migrations and hooks.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import PocketBase from 'pocketbase'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const PB_DIR = resolve(import.meta.dirname, '../../pocketbase')
const PORT = 8091
const URL = `http://127.0.0.1:${PORT}`

// 1×1 transparent PNG
const PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
)

let server: ChildProcess
let dataDir: string

async function waitForHealth() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${URL}/api/health`)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('PocketBase did not start')
}

/** A new account; with setUp, its home gets a Kitchen and Heating as the setup screens would create. */
async function signUp(email: string, { setUp = true } = {}) {
  const client = new PocketBase(URL)
  client.autoCancellation(false)
  const password = 'test-password-123'
  await client.collection('users').create({ email, password, passwordConfirm: password })
  await client.collection('users').authWithPassword(email, password)
  const house = await client.collection('houses').getFirstListItem('')
  if (setUp) {
    await client.collection('spaces').create({ house: house.id, name: 'Kitchen', type: 'room' })
    await client.collection('spaces').create({ house: house.id, name: 'Heating', type: 'system' })
    await client.collection('houses').update(house.id, { setup_complete: true })
  }
  return { client, house }
}

let a: Awaited<ReturnType<typeof signUp>>
let b: Awaited<ReturnType<typeof signUp>>
let aSpaceId: string
let aEntryId: string
let aAttachment: { id: string; file: string }

const ALLOWANCE = 300_000
const ADMIN_PASSWORD = randomUUID()

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'mantel-pb-'))
  // An admin account must exist, or PocketBase opens its first-run page in the browser.
  spawnSync(join(PB_DIR, 'pocketbase'), [
    'superuser',
    'upsert',
    'participant_admin@example.test',
    ADMIN_PASSWORD,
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
    // A tiny file allowance so the 2 GB limit can be tested with small files.
    { stdio: 'ignore', env: { ...process.env, MANTEL_ACCOUNT_BYTES: String(ALLOWANCE) } },
  )
  await waitForHealth()

  a = await signUp('participant_001@example.test')
  b = await signUp('participant_002@example.test')

  const aSpace = await a.client.collection('spaces').getFirstListItem('name = "Kitchen"')
  aSpaceId = aSpace.id
  const entry = await a.client.collection('entries').create({
    house: a.house.id,
    space: aSpaceId,
    title: 'Boiler service',
    entry_date: '2026-10-14 00:00:00.000Z',
    category: 'maintenance',
    cost: 95,
  })
  aEntryId = entry.id

  const form = new FormData()
  form.append('entry', aEntryId)
  form.append('file_name', 'pixel.png')
  form.append('file_type', 'image')
  form.append('file', new Blob([PNG], { type: 'image/png' }), 'pixel.png')
  const att = await a.client.collection('attachments').create(form)
  aAttachment = { id: att.id, file: att.file }
})

afterAll(() => {
  server?.kill()
  if (dataDir) rmSync(dataDir, { recursive: true, force: true })
})

describe('signup seeding', () => {
  it('creates one house, not yet set up and with no spaces: the owner picks them', async () => {
    const c = await signUp('participant_003@example.test', { setUp: false })
    const houses = await c.client.collection('houses').getFullList()
    expect(houses).toHaveLength(1)
    expect(houses[0]).toMatchObject({ name: 'My House', setup_complete: false })
    expect(await c.client.collection('spaces').getFullList()).toHaveLength(0)
  })

  it('does not let users create extra houses directly', async () => {
    await expect(a.client.collection('houses').create({ user: a.client.authStore.record!.id, name: 'Second' })).rejects.toThrow()
  })
})

describe('isolation between users', () => {
  it("hides A's records from B's lists", async () => {
    const bc = b.client
    expect((await bc.collection('houses').getFullList()).map((h) => h.id)).toEqual([b.house.id])
    expect(await bc.collection('spaces').getFullList({ filter: `house = "${a.house.id}"` })).toHaveLength(0)
    expect(await bc.collection('entries').getFullList()).toHaveLength(0)
    expect(await bc.collection('attachments').getFullList()).toHaveLength(0)
  })

  it("blocks B from viewing A's records by id", async () => {
    const bc = b.client
    await expect(bc.collection('houses').getOne(a.house.id)).rejects.toMatchObject({ status: 404 })
    await expect(bc.collection('spaces').getOne(aSpaceId)).rejects.toMatchObject({ status: 404 })
    await expect(bc.collection('entries').getOne(aEntryId)).rejects.toMatchObject({ status: 404 })
    await expect(bc.collection('attachments').getOne(aAttachment.id)).rejects.toMatchObject({ status: 404 })
  })

  it("blocks B from changing or deleting A's records", async () => {
    const bc = b.client
    await expect(bc.collection('houses').update(a.house.id, { name: 'Taken' })).rejects.toThrow()
    await expect(bc.collection('spaces').update(aSpaceId, { name: 'Taken' })).rejects.toThrow()
    await expect(bc.collection('entries').update(aEntryId, { title: 'Taken' })).rejects.toThrow()
    await expect(bc.collection('spaces').delete(aSpaceId)).rejects.toThrow()
    await expect(bc.collection('entries').delete(aEntryId)).rejects.toThrow()
    await expect(bc.collection('attachments').delete(aAttachment.id)).rejects.toThrow()

    const entry = await a.client.collection('entries').getOne(aEntryId)
    expect(entry.title).toBe('Boiler service')
  })

  it("blocks B from adding records to A's house", async () => {
    const bc = b.client
    await expect(
      bc.collection('entries').create({ house: a.house.id, title: 'x', entry_date: '2026-01-01', category: 'note' }),
    ).rejects.toThrow()
    await expect(bc.collection('spaces').create({ house: a.house.id, name: 'x', type: 'room' })).rejects.toThrow()

    const form = new FormData()
    form.append('entry', aEntryId)
    form.append('file_name', 'x.png')
    form.append('file_type', 'image')
    form.append('file', new Blob([PNG], { type: 'image/png' }), 'x.png')
    await expect(bc.collection('attachments').create(form)).rejects.toThrow()
  })

  it("blocks B from linking an entry to A's space", async () => {
    await expect(
      b.client.collection('entries').create({
        house: b.house.id,
        space: aSpaceId,
        title: 'x',
        entry_date: '2026-01-01',
        category: 'note',
      }),
    ).rejects.toThrow()
  })

  it("blocks B from moving an entry or thing to A's space on update", async () => {
    const bc = b.client
    const entry = await bc.collection('entries').create({ house: b.house.id, title: 'x', entry_date: '2026-01-01', category: 'note' })
    const item = await bc.collection('items').create({ house: b.house.id, kind: 'finish', name: 'x' })

    await expect(bc.collection('entries').update(entry.id, { space: aSpaceId })).rejects.toMatchObject({ status: 400 })
    await expect(bc.collection('items').update(item.id, { space: aSpaceId })).rejects.toMatchObject({ status: 400 })

    expect((await bc.collection('entries').getOne(entry.id)).space).toBe('')
    expect((await bc.collection('items').getOne(item.id)).space).toBe('')
    await bc.collection('entries').delete(entry.id)
    await bc.collection('items').delete(item.id)
  })

  it('blocks moving records between houses', async () => {
    await expect(a.client.collection('entries').update(aEntryId, { house: b.house.id })).rejects.toThrow()
    await expect(a.client.collection('houses').update(a.house.id, { user: b.client.authStore.record!.id })).rejects.toThrow()
  })

  it("serves A's protected file only with A's file token", async () => {
    const path = `${URL}/api/files/attachments/${aAttachment.id}/${aAttachment.file}`
    expect((await fetch(path)).ok).toBe(false)

    const bToken = await b.client.files.getToken()
    expect((await fetch(`${path}?token=${bToken}`)).ok).toBe(false)

    const aToken = await a.client.files.getToken()
    expect((await fetch(`${path}?token=${aToken}`)).ok).toBe(true)
  })

  it('refuses signed-out visitors before they reach any records (401)', async () => {
    const anon = new PocketBase(URL)
    const collections = ['users', 'houses', 'spaces', 'entries', 'items', 'attachments', 'contacts', 'space_counts', 'spend_totals']
    for (const name of collections) {
      await expect(anon.collection(name).getList(1, 1)).rejects.toMatchObject({ status: 401 })
    }
    await expect(anon.collection('entries').getOne(aEntryId)).rejects.toMatchObject({ status: 401 })
    await expect(anon.collection('entries').create({ house: a.house.id, title: 'x' })).rejects.toMatchObject({ status: 401 })
    await expect(anon.collection('entries').update(aEntryId, { title: 'x' })).rejects.toMatchObject({ status: 401 })
    await expect(anon.collection('entries').delete(aEntryId)).rejects.toMatchObject({ status: 401 })
    const batch = await fetch(`${URL}/api/batch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"requests":[]}' })
    expect(batch.status).toBe(401)
    // A made-up or out-of-date token counts as signed out
    const forged = await fetch(`${URL}/api/collections/entries/records`, { headers: { Authorization: 'not-a-real-token' } })
    expect(forged.status).toBe(401)
    expect(await forged.json()).toMatchObject({ message: 'Log in to continue.' })
  })

  it('still lets signed-out visitors reach the ways in', async () => {
    const anon = new PocketBase(URL)
    await expect(anon.collection('users').listAuthMethods()).resolves.toBeTruthy()
    await expect(anon.collection('users').authWithPassword('participant_001@example.test', 'wrong')).rejects.toMatchObject({ status: 400 })
    await expect(anon.collection('_superusers').authWithPassword('participant_admin@example.test', 'wrong')).rejects.toMatchObject({ status: 400 })
    await expect(anon.collection('users').requestPasswordReset('participant_001@example.test')).resolves.toBe(true)
    // Sign-up reaches its own checks (here: the passwords don't match)
    await expect(anon.collection('users').create({ email: 'participant_099@example.test', password: 'a-password-123', passwordConfirm: 'other' })).rejects.toMatchObject({ status: 400 })
    expect((await fetch(`${URL}/api/health`)).ok).toBe(true)
  })
})

describe('home and room details', () => {
  const refused = { status: 400 }

  it('lets owners record home details, within sensible limits', async () => {
    const saved = await a.client.collection('houses').update(a.house.id, {
      property_type: 'semi_detached',
      year_built: 1934,
      moved_in: '2023-06-16 00:00:00.000Z',
      uprn: '100000000001',
    })
    expect(saved).toMatchObject({ property_type: 'semi_detached', year_built: 1934, uprn: '100000000001' })
    const update = (data: Record<string, unknown>) => a.client.collection('houses').update(a.house.id, data)
    await expect(update({ year_built: new Date().getFullYear() + 1 })).rejects.toMatchObject(refused)
    await expect(update({ moved_in: '1850-01-01 00:00:00.000Z' })).rejects.toMatchObject(refused)
    await expect(update({ uprn: 'ABC123' })).rejects.toMatchObject(refused)
    await expect(update({ uprn: '1234567890123' })).rejects.toMatchObject(refused)
    await expect(update({ property_type: 'castle' })).rejects.toMatchObject(refused)
  })

  it('gives rooms a size, but not systems', async () => {
    const room = await a.client.collection('spaces').create({
      house: a.house.id,
      name: 'Study',
      type: 'room',
      length: 3,
      width: 2.5,
      height: 2.4,
    })
    expect(room).toMatchObject({ length: 3, width: 2.5, height: 2.4 })
    expect(room).not.toHaveProperty('floor') // removed 31-12-2026
    await expect(a.client.collection('spaces').update(room.id, { length: 101 })).rejects.toMatchObject(refused)
    const system = { house: a.house.id, name: 'Solar', type: 'system' }
    await expect(a.client.collection('spaces').create({ ...system, length: 3 })).rejects.toMatchObject(refused)
  })

  it("never lets one household change another's home details", async () => {
    await expect(b.client.collection('houses').update(a.house.id, { year_built: 1800 })).rejects.toThrow()
  })
})

describe('space lifecycle: add and rename only', () => {
  it('lets owners add and rename spaces', async () => {
    const loft = await a.client.collection('spaces').create({ house: a.house.id, name: 'Loft', type: 'room' })
    const renamed = await a.client.collection('spaces').update(loft.id, { name: 'Attic' })
    expect(renamed.name).toBe('Attic')
  })

  it('does not let owners delete a space', async () => {
    await expect(a.client.collection('spaces').delete(aSpaceId)).rejects.toThrow()
    expect((await a.client.collection('spaces').getOne(aSpaceId)).name).toBe('Kitchen')
  })

  it('does not let owners change a space between room and system', async () => {
    await expect(a.client.collection('spaces').update(aSpaceId, { type: 'system' })).rejects.toThrow()
    expect((await a.client.collection('spaces').getOne(aSpaceId)).type).toBe('room')
  })
})

describe('things (items)', () => {
  let aItemId: string
  let aItemFile: { id: string; file: string }

  function pdfForm(field: 'entry' | 'item', id: string) {
    const form = new FormData()
    form.append(field, id)
    form.append('file_name', 'manual.pdf')
    form.append('file_type', 'pdf')
    form.append('file', new Blob([new TextEncoder().encode('%PDF-1.4\n%%EOF\n')], { type: 'application/pdf' }), 'manual.pdf')
    return form
  }

  beforeAll(async () => {
    const space = await a.client.collection('spaces').getFirstListItem('name = "Heating"')
    const item = await a.client.collection('items').create({
      house: a.house.id,
      space: space.id,
      kind: 'appliance',
      name: 'Combi boiler',
      details: { make: 'Example Heat', warranty_until: '2031-03-03' },
    })
    aItemId = item.id
    const att = await a.client.collection('attachments').create(pdfForm('item', aItemId))
    aItemFile = { id: att.id, file: att.file }
  })

  it('lets owners create, update and delete things', async () => {
    const finish = await a.client.collection('items').create({ house: a.house.id, kind: 'finish', name: 'Hall paint' })
    expect((await a.client.collection('items').update(finish.id, { name: 'Hall walls' })).name).toBe('Hall walls')
    await a.client.collection('items').delete(finish.id)
  })

  it("hides A's things and their files from B", async () => {
    expect(await b.client.collection('items').getFullList()).toHaveLength(0)
    await expect(b.client.collection('items').getOne(aItemId)).rejects.toMatchObject({ status: 404 })
    await expect(b.client.collection('attachments').getOne(aItemFile.id)).rejects.toMatchObject({ status: 404 })
    const path = `${URL}/api/files/attachments/${aItemFile.id}/${aItemFile.file}`
    expect((await fetch(`${path}?token=${await b.client.files.getToken()}`)).ok).toBe(false)
    expect((await fetch(`${path}?token=${await a.client.files.getToken()}`)).ok).toBe(true)
  })

  it("blocks B from changing, deleting or adding to A's things", async () => {
    await expect(b.client.collection('items').update(aItemId, { name: 'Taken' })).rejects.toThrow()
    await expect(b.client.collection('items').delete(aItemId)).rejects.toThrow()
    await expect(b.client.collection('items').create({ house: a.house.id, kind: 'document', name: 'x' })).rejects.toThrow()
    await expect(b.client.collection('attachments').create(pdfForm('item', aItemId))).rejects.toThrow()
  })

  it("blocks putting a thing in another household's space, or moving it between houses", async () => {
    const aSpace = await a.client.collection('spaces').getFirstListItem('name = "Kitchen"')
    await expect(
      b.client.collection('items').create({ house: b.house.id, space: aSpace.id, kind: 'appliance', name: 'x' }),
    ).rejects.toThrow()
    await expect(a.client.collection('items').update(aItemId, { house: b.house.id })).rejects.toThrow()
  })

  it('needs exactly one owner for an attachment: a record or a thing', async () => {
    const both = pdfForm('item', aItemId)
    both.append('entry', aEntryId)
    await expect(a.client.collection('attachments').create(both)).rejects.toThrow()
    const neither = pdfForm('item', aItemId)
    neither.delete('item')
    await expect(a.client.collection('attachments').create(neither)).rejects.toThrow()
  })

  it('only lets a measurement belong to a room', async () => {
    const room = await a.client.collection('spaces').getFirstListItem('name = "Kitchen"')
    const system = await a.client.collection('spaces').getFirstListItem('name = "Heating"')
    const sizes = { house: a.house.id, kind: 'measurement', name: 'Alcove', details: { width: 60, unit: 'cm' } }
    await expect(a.client.collection('items').create({ ...sizes, space: system.id })).rejects.toMatchObject({ status: 400 })
    await expect(a.client.collection('items').create(sizes)).rejects.toMatchObject({ status: 400 })
    const ok = await a.client.collection('items').create({ ...sizes, space: room.id })
    await expect(a.client.collection('items').update(ok.id, { space: system.id })).rejects.toMatchObject({ status: 400 })
    await expect(a.client.collection('items').update(ok.id, { space: '' })).rejects.toMatchObject({ status: 400 })
    // Other things can still sit in a system or the whole house.
    await expect(a.client.collection('items').update(aItemId, { space: system.id })).resolves.toBeTruthy()
    await a.client.collection('items').delete(ok.id)
  })

  it('removes its files when a thing is deleted', async () => {
    const temp = await a.client.collection('items').create({ house: a.house.id, kind: 'document', name: 'Old manual' })
    const att = await a.client.collection('attachments').create(pdfForm('item', temp.id))
    await a.client.collection('items').delete(temp.id)
    await expect(a.client.collection('attachments').getOne(att.id)).rejects.toMatchObject({ status: 404 })
  })
})

describe('contacts', () => {
  let aContactId: string

  beforeAll(async () => {
    const contact = await a.client.collection('contacts').create({
      house: a.house.id,
      business_name: 'Example Heating Ltd',
      contact_name: 'Sam Example',
      address: '1 Example Street\nExampletown',
      phone: '+44 (0)1632 960000',
      email: 'office@example.test',
      website: 'https://example.test',
    })
    aContactId = contact.id
  })

  it('needs only a business name, and checks the rest', async () => {
    const c = a.client.collection('contacts')
    const bare = await c.create({ house: a.house.id, business_name: 'Just a name' })
    await c.delete(bare.id)
    for (const bad of [
      { business_name: '' },
      { business_name: 'x', email: 'not-an-email' },
      { business_name: 'x', website: 'not a website' },
      { business_name: 'x', phone: 'call me maybe' },
      { business_name: 'x'.repeat(201) },
    ]) {
      await expect(c.create({ house: a.house.id, ...bad })).rejects.toMatchObject({ status: 400 })
    }
  })

  it("keeps A's contacts from B", async () => {
    const bc = b.client.collection('contacts')
    expect(await bc.getFullList()).toHaveLength(0)
    await expect(bc.getOne(aContactId)).rejects.toMatchObject({ status: 404 })
    await expect(bc.update(aContactId, { business_name: 'Taken' })).rejects.toThrow()
    await expect(bc.delete(aContactId)).rejects.toThrow()
    await expect(bc.create({ house: a.house.id, business_name: 'x' })).rejects.toThrow()
    await expect(a.client.collection('contacts').update(aContactId, { house: b.house.id })).rejects.toThrow()
  })

  it("blocks B from linking a record to A's contact, on create or update", async () => {
    const entries = b.client.collection('entries')
    const base = { house: b.house.id, title: 'x', entry_date: '2026-01-01', category: 'note' }
    await expect(entries.create({ ...base, contact: aContactId })).rejects.toMatchObject({ status: 400 })
    const mine = await entries.create(base)
    await expect(entries.update(mine.id, { contact: aContactId })).rejects.toMatchObject({ status: 400 })
    expect((await entries.getOne(mine.id)).contact).toBe('')
    await entries.delete(mine.id)
  })

  it('unlinks records, and keeps them, when a contact is removed', async () => {
    const temp = await a.client.collection('contacts').create({ house: a.house.id, business_name: 'Short-lived Ltd' })
    const linked = await a.client.collection('entries').create({
      house: a.house.id,
      contact: temp.id,
      title: 'Gutter clear',
      entry_date: '2026-03-01',
      category: 'maintenance',
    })
    await a.client.collection('contacts').delete(temp.id)
    const kept = await a.client.collection('entries').getOne(linked.id)
    expect(kept.contact).toBe('')
    await a.client.collection('entries').delete(linked.id)
  })
})

describe('totals and counts (views)', () => {
  it('counts records per space and spend per year for the owner', async () => {
    const counts = await a.client.collection('space_counts').getFullList()
    expect(counts.find((c) => c.space === aSpaceId)).toMatchObject({ records: 1 })
    const spend = await a.client.collection('spend_totals').getFullList()
    expect(spend).toEqual([
      expect.objectContaining({ space: aSpaceId, category: 'maintenance', year: 2026, pence: 9500, costed: 1 }),
    ])
  })

  it('stay current without any refresh step', async () => {
    const extra = await a.client.collection('entries').create({
      house: a.house.id,
      title: 'New Year job',
      entry_date: '2026-12-31 00:00:00.000Z',
      category: 'project',
      cost: 0.1,
    })
    const spend = await a.client.collection('spend_totals').getFullList({ filter: 'category = "project"' })
    expect(spend).toEqual([expect.objectContaining({ space: '', year: 2026, pence: 10 })])
    await a.client.collection('entries').delete(extra.id)
    expect(await a.client.collection('spend_totals').getFullList({ filter: 'category = "project"' })).toHaveLength(0)
  })

  it("never shows one household's totals to another, or to visitors", async () => {
    for (const name of ['space_counts', 'spend_totals']) {
        expect((await b.client.collection(name).getFullList()).every((r) => r.house === b.house.id)).toBe(true)
      expect(await b.client.collection(name).getFullList({ filter: `house = "${a.house.id}"` })).toHaveLength(0)
      await expect(new PocketBase(URL).collection(name).getFullList()).rejects.toMatchObject({ status: 401 })
      expect((await a.client.collection(name).getFullList()).length).toBeGreaterThan(0)
    }
  })
})

describe('server-side checks (direct API calls)', () => {
  const entry = (extra: Record<string, unknown>) =>
    a.client.collection('entries').create({
      house: a.house.id,
      title: 'Check',
      entry_date: '2026-10-14 00:00:00.000Z',
      category: 'maintenance',
      ...extra,
    })
  const thing = (kind: string, details: unknown) =>
    a.client.collection('items').create({ house: a.house.id, space: aSpaceId, kind, name: 'Check', details })
  const refused = { status: 400 }

  it('keeps record dates between 1900 and a year ahead', async () => {
    await expect(entry({ entry_date: '0026-10-14 00:00:00.000Z' })).rejects.toMatchObject(refused)
    await expect(entry({ entry_date: '1899-12-31 00:00:00.000Z' })).rejects.toMatchObject(refused)
    const twoYears = new Date(Date.now() + 2 * 366 * 86_400_000).toISOString().slice(0, 10)
    await expect(entry({ entry_date: `${twoYears} 00:00:00.000Z` })).rejects.toMatchObject(refused)
    const old = await entry({ entry_date: '1900-01-01 00:00:00.000Z' })
    await a.client.collection('entries').delete(old.id)
  })

  it('caps costs and checks record details', async () => {
    await expect(entry({ cost: 10_000_000.01 })).rejects.toMatchObject(refused)
    await expect(entry({ details: { guarantee_until: 'banana' } })).rejects.toMatchObject(refused)
    await expect(entry({ details: { guarantee_until: '2026-02-30' } })).rejects.toMatchObject(refused)
    await expect(entry({ details: { script: '<script>alert(1)</script>' } })).rejects.toMatchObject(refused)
    await expect(entry({ details: ['not', 'an', 'object'] })).rejects.toMatchObject(refused)
    const ok = await entry({ cost: 10_000_000, details: { guarantee_until: '2051-10-14' } })
    await a.client.collection('entries').delete(ok.id)
  })

  it("checks each kind of thing's details", async () => {
    await expect(thing('appliance', { price: -1 })).rejects.toMatchObject(refused)
    await expect(thing('appliance', { make: 'x'.repeat(201) })).rejects.toMatchObject(refused)
    await expect(thing('appliance', { make: 42 })).rejects.toMatchObject(refused)
    await expect(thing('finish', { material: 'lava' })).rejects.toMatchObject(refused)
    await expect(thing('document', { expires_on: '2101-01-01' })).rejects.toMatchObject(refused)
    await expect(thing('measurement', { unit: 'cm' })).rejects.toMatchObject(refused) // no size
    await expect(thing('measurement', { width: 0, unit: 'cm' })).rejects.toMatchObject(refused)
    await expect(thing('measurement', { width: 100_001, unit: 'cm' })).rejects.toMatchObject(refused)
    await expect(thing('measurement', { width: 60, unit: 'furlong' })).rejects.toMatchObject(refused)
    const ok = await thing('appliance', { make: 'Example', price: 450.5, warranty_until: '2031-03-03' })
    await a.client.collection('items').delete(ok.id)
  })

  it('takes file size and type from the file itself, and attachments cannot be edited', async () => {
    const form = new FormData()
    form.append('entry', aEntryId)
    form.append('file_name', 'pixel.png')
    form.append('file_type', 'pdf') // wrong on purpose
    form.append('file_size', '1') // wrong on purpose
    form.append('file', new Blob([PNG], { type: 'image/png' }), 'pixel.png')
    const att = await a.client.collection('attachments').create(form)
    expect(att).toMatchObject({ file_type: 'image', file_size: PNG.length })
    await expect(a.client.collection('attachments').update(att.id, { file_size: 1 })).rejects.toThrow()
    await a.client.collection('attachments').delete(att.id)
  })

  it('refuses files over 10 MB', async () => {
    const form = new FormData()
    form.append('entry', aEntryId)
    form.append('file_name', 'big.pdf')
    form.append('file_type', 'pdf')
    const big = new Uint8Array(10 * 1024 * 1024 + 1)
    big.set(new TextEncoder().encode('%PDF-1.4\n'))
    form.append('file', new Blob([big], { type: 'application/pdf' }), 'big.pdf')
    await expect(a.client.collection('attachments').create(form)).rejects.toMatchObject(refused)
  })

  it("stops uploads once a house's file allowance is used, without affecting other houses", async () => {
    const upload = (client: PocketBase, entryId: string, bytes: number) => {
      const body = new Uint8Array(bytes)
      body.set(new TextEncoder().encode('%PDF-1.4\n'))
      const form = new FormData()
      form.append('entry', entryId)
      form.append('file_name', 'filler.pdf')
      form.append('file_type', 'pdf')
      form.append('file', new Blob([body], { type: 'application/pdf' }), 'filler.pdf')
      return client.collection('attachments').create(form)
    }
    const first = await upload(a.client, aEntryId, ALLOWANCE / 2)
    await expect(upload(a.client, aEntryId, ALLOWANCE / 2)).rejects.toMatchObject({
      status: 400,
      message: 'This logbook has used its 2 GB of file space.',
    })
    const bEntry = await b.client.collection('entries').create({
      house: b.house.id,
      title: 'B entry',
      entry_date: '2026-10-14 00:00:00.000Z',
      category: 'note',
    })
    await expect(upload(b.client, bEntry.id, ALLOWANCE / 2)).resolves.toBeTruthy()
    // Removing files frees the space again.
    await a.client.collection('attachments').delete(first.id)
    await expect(upload(a.client, aEntryId, ALLOWANCE / 2)).resolves.toBeTruthy()
  })
})

// Last: it uses up this machine's sign-in allowance for a minute.
describe('household members', () => {
  let admin: PocketBase
  let c: Awaited<ReturnType<typeof signUp>>
  let cId: string

  beforeAll(async () => {
    admin = new PocketBase(URL)
    admin.autoCancellation(false)
    await admin.collection('_superusers').authWithPassword('participant_admin@example.test', ADMIN_PASSWORD)
    c = await signUp('participant_004@example.test')
    cId = c.client.authStore.record!.id
    await admin.collection('houses').update(a.house.id, { 'members+': cId })
  })

  afterAll(async () => {
    await admin.collection('houses').update(a.house.id, { 'members-': cId })
  })

  it("lets a member see and change everything in the house", async () => {
    const cc = c.client
    expect((await cc.collection('houses').getFullList()).map((h) => h.id).sort()).toEqual([a.house.id, c.house.id].sort())
    expect(await cc.collection('spaces').getOne(aSpaceId)).toMatchObject({ house: a.house.id })
    expect((await cc.collection('entries').getOne(aEntryId)).title).toBe('Boiler service')
    await expect(cc.collection('attachments').getOne(aAttachment.id)).resolves.toBeTruthy()
    const token = await cc.files.getToken()
    expect((await fetch(`${URL}/api/files/attachments/${aAttachment.id}/${aAttachment.file}?token=${token}`)).ok).toBe(true)

    const contact = await cc.collection('contacts').create({ house: a.house.id, business_name: 'Shared Plumbing' })
    const entry = await cc.collection('entries').create({
      house: a.house.id,
      space: aSpaceId,
      contact: contact.id,
      title: 'Tap washer',
      entry_date: '2026-06-01',
      category: 'maintenance',
    })
    expect((await cc.collection('entries').update(entry.id, { title: 'Tap washer replaced' })).title).toBe('Tap washer replaced')
    const item = await cc.collection('items').create({ house: a.house.id, kind: 'finish', name: 'Hall paint' })
    // The owner sees what the member added
    expect((await a.client.collection('entries').getOne(entry.id)).title).toBe('Tap washer replaced')
    await cc.collection('items').delete(item.id)
    await cc.collection('entries').delete(entry.id)
    await cc.collection('contacts').delete(contact.id)
  })

  it("shows a member the house's totals, without doubling the owner's", async () => {
    const counts = await c.client.collection('space_counts').getFullList({ filter: `house = "${a.house.id}"` })
    expect(counts.find((r) => r.space === aSpaceId)).toMatchObject({ records: 1, user: cId })
    const owners = await a.client.collection('space_counts').getFullList({ filter: `space = "${aSpaceId}"` })
    expect(owners).toEqual([expect.objectContaining({ records: 1, user: a.client.authStore.record!.id })])
    expect(await c.client.collection('spend_totals').getFullList({ filter: `house = "${a.house.id}"` })).toEqual([
      expect.objectContaining({ pence: 9500 }),
    ])
  })

  it('lets only the owner edit the house, and nobody change its members through the API', async () => {
    const refused = c.client.collection('houses').update(a.house.id, { name: 'Taken' })
    await expect(refused).rejects.toThrow()
    const owner = a.client.collection('houses')
    const bId = b.client.authStore.record!.id
    await expect(owner.update(a.house.id, { members: [cId, bId] })).rejects.toThrow()
    await expect(owner.update(a.house.id, { 'members+': bId })).rejects.toThrow()
    await expect(owner.update(a.house.id, { 'members-': cId })).rejects.toThrow()
    await expect(c.client.collection('houses').update(c.house.id, { 'members+': bId })).rejects.toThrow()
    expect((await owner.getOne(a.house.id)).members).toEqual([cId])
    expect((await owner.update(a.house.id, { name: 'Still mine' })).name).toBe('Still mine') // other edits still work
  })

  it('keeps everyone else out, and cuts a member off as soon as they are removed', async () => {
    expect(await b.client.collection('entries').getFullList({ filter: `house = "${a.house.id}"` })).toHaveLength(0)
    await expect(b.client.collection('houses').getOne(a.house.id)).rejects.toMatchObject({ status: 404 })

    await admin.collection('houses').update(a.house.id, { 'members-': cId })
    await expect(c.client.collection('entries').getOne(aEntryId)).rejects.toMatchObject({ status: 404 })
    expect(await c.client.collection('space_counts').getFullList({ filter: `house = "${a.house.id}"` })).toHaveLength(0)
    expect((await c.client.collection('houses').getFullList()).map((h) => h.id)).toEqual([c.house.id])
    await admin.collection('houses').update(a.house.id, { 'members+': cId }) // for afterAll
  })
})

describe('rate limits (on outside --dev)', () => {
  it('slows down password guessing', async () => {
    const guesser = new PocketBase(URL)
    const statuses: number[] = []
    // 21 tries: the limit counts in fixed one-minute windows, so even if a window resets part-way,
    // at most 10 + 10 get through before a refusal.
    for (let i = 0; i < 21; i++) {
      const res = await guesser
        .collection('users')
        .authWithPassword('participant_001@example.test', `wrong-${i}`)
        .then(() => 200)
        .catch((err) => err.status as number)
      statuses.push(res)
    }
    // At most 10 sign-in attempts a minute (earlier sign-ins in this run count too), then refused.
    expect(statuses).toContain(429)
    expect(statuses.every((s) => s === 400 || s === 429)).toBe(true) // wrong passwords, then "too many"
    expect(statuses.filter((s) => s === 400).length).toBeLessThanOrEqual(20)
  })
})
