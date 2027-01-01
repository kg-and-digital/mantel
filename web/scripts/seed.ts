// Seeds demo accounts into a LOCAL PocketBase. Re-running resets them.
//   npm run seed                       (PocketBase on http://127.0.0.1:8090)
//   PB_URL=http://127.0.0.1:8091 npm run seed
// Only the demo accounts in e2e/fixtures.ts are touched.

import PocketBase from 'pocketbase'
import { CONTACT_DETAILS, DEMO_USERS, fixtureDate, type FixtureUser } from '../e2e/fixtures.ts'
import { makeFile } from '../e2e/generate-files.ts'

const PB_URL = process.env.PB_URL ?? 'http://127.0.0.1:8090'

const host = new URL(PB_URL).hostname
if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
  console.error(`Refusing to seed ${PB_URL}: demo data is for local PocketBase only.`)
  process.exit(1)
}

// --- Seeding ---------------------------------------------------------------

async function resetUser(pb: PocketBase, user: FixtureUser) {
  try {
    await pb.collection('users').authWithPassword(user.email, user.password)
    await pb.collection('users').delete(pb.authStore.record!.id) // cascades to house, spaces, entries, files
  } catch {
    // not there yet
  }
  pb.authStore.clear()
  await pb.collection('users').create({ email: user.email, password: user.password, passwordConfirm: user.password })
  await pb.collection('users').authWithPassword(user.email, user.password)
}

async function seedUser(user: FixtureUser) {
  const pb = new PocketBase(PB_URL)
  pb.autoCancellation(false)
  await resetUser(pb, user)

  const house = await pb.collection('houses').getFirstListItem('')
  const { moved_in, ...details } = user.house
  await pb.collection('houses').update(house.id, {
    ...details,
    moved_in: moved_in ? `${moved_in} 00:00:00.000Z` : '',
    setup_complete: true, // as if the owner had finished the setup screens
  })

  for (const space of user.spaces) {
    await pb.collection('spaces').create({ house: house.id, ...space })
  }
  const spaces = new Map((await pb.collection('spaces').getFullList()).map((s) => [s.name as string, s.id]))

  const contacts = new Map<string, string>()
  for (const name of new Set(user.entries.map((e) => e.contractor).filter((n) => n !== undefined))) {
    const contact = await pb.collection('contacts').create({ house: house.id, business_name: name, ...CONTACT_DETAILS[name] })
    contacts.set(name, contact.id)
  }

  let files = 0
  for (const e of user.entries) {
    const spaceId = e.space ? spaces.get(e.space) : ''
    if (spaceId === undefined) throw new Error(`Unknown space "${e.space}" in fixture "${e.title}"`)
    const record = await pb.collection('entries').create({
      house: house.id,
      space: spaceId,
      title: e.title,
      entry_date: `${fixtureDate(e)} 00:00:00.000Z`,
      category: e.category,
      notes: e.notes ?? '',
      cost: e.cost ?? 0,
      contact: e.contractor ? contacts.get(e.contractor) : '',
      routine: e.routine ?? false,
      done_by: e.doneBy ?? '',
      details: e.details ?? null,
    })
    for (const f of e.files ?? []) {
      const { blob, size, type } = makeFile(f)
      const form = new FormData()
      form.append('entry', record.id)
      form.append('file', blob, f.name)
      form.append('file_name', f.name)
      form.append('file_type', type)
      form.append('file_size', String(size))
      await pb.collection('attachments').create(form)
      files++
    }
  }
  for (const it of user.items) {
    const spaceId = it.space ? spaces.get(it.space) : ''
    if (spaceId === undefined) throw new Error(`Unknown space "${it.space}" in fixture "${it.name}"`)
    const record = await pb.collection('items').create({
      house: house.id,
      space: spaceId,
      kind: it.kind,
      name: it.name,
      details: it.details ?? null,
      notes: it.notes ?? '',
    })
    for (const f of it.files ?? []) {
      const { blob, size, type } = makeFile(f)
      const form = new FormData()
      form.append('item', record.id)
      form.append('file', blob, f.name)
      form.append('file_name', f.name)
      form.append('file_type', type)
      form.append('file_size', String(size))
      await pb.collection('attachments').create(form)
      files++
    }
  }
  return { entries: user.entries.length, things: user.items.length, files }
}

try {
  await fetch(`${PB_URL}/api/health`)
} catch {
  console.error(`PocketBase isn't reachable at ${PB_URL}. Start it with \`npm run dev\` first.`)
  process.exit(1)
}

for (const user of DEMO_USERS) {
  const { entries, things, files } = await seedUser(user)
  console.log(`${user.email}  ${user.house.name}: ${entries} records, ${things} things, ${files} files`)
}
console.log(`\nLog in with either account; password: ${DEMO_USERS[0].password}`)
