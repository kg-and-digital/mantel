// Seeds one large, synthetic household into a LOCAL PocketBase, to see how the app copes with
// 20 years of use. Re-running resets it. Pair with `npm run measure`.
//   npm run seed:stress                       (PocketBase on http://127.0.0.1:8090)
//   PB_URL=http://127.0.0.1:8093 npm run seed:stress
// Only the stress account below is touched. Data is generated from a fixed seed, so runs match.

import PocketBase from 'pocketbase'
import { STANDARD_SPACES } from '../e2e/fixtures.ts'
import { makePdf, makePhoto } from '../e2e/generate-files.ts'
import { STRESS_USER } from './stress-user.ts'

const PB_URL = process.env.PB_URL ?? 'http://127.0.0.1:8090'
const SIZE = {
  entries: Number(process.env.STRESS_ENTRIES ?? 10_000),
  things: Number(process.env.STRESS_THINGS ?? 300),
  measurements: Number(process.env.STRESS_MEASUREMENTS ?? 200),
  files: Number(process.env.STRESS_FILES ?? 2_000),
}
const YEARS = 20
const CONCURRENCY = 16

const host = new URL(PB_URL).hostname
if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
  console.error(`Refusing to seed ${PB_URL}: stress data is for local PocketBase only.`)
  process.exit(1)
}

// Small deterministic random generator (mulberry32), so every run creates the same data.
let state = 20261230
function random() {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))

const TITLES = [
  'Boiler service', 'Gutters cleared', 'Smoke alarms tested', 'Tap washer replaced', 'Fence panel replaced',
  'Bedroom repainted', 'Radiator bled', 'Window seal fixed', 'Water meter reading', 'Roof tiles checked',
  'Drain unblocked', 'Loft insulation topped up', 'Garden shed treated', 'Extractor fan cleaned', 'Damp patch noticed',
]
const CONTRACTORS = ['', '', '', 'Example Plumbing Ltd', 'Northgate Builders', 'Brightwire Electrical', 'Warmhome Heating Ltd']
const CATEGORIES = ['maintenance', 'maintenance', 'project', 'note'] as const
const NOTES = [
  '',
  '',
  'Checked everything else while there.',
  '- Parts ordered\n- Follow-up in spring',
  'Receipt in the kitchen drawer. Guarantee for 2 years from the date of the work.',
]

/** Runs fn for 0..count-1 with a few requests in flight at once. */
async function inParallel(count: number, fn: (i: number) => Promise<unknown>, label: string) {
  let next = 0
  let done = 0
  const worker = async () => {
    while (next < count) {
      const i = next++
      await fn(i)
      if (++done % 1000 === 0) console.log(`  ${label}: ${done} / ${count}`)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
}

async function main() {
  const started = performance.now()
  const pb = new PocketBase(PB_URL)
  pb.autoCancellation(false)

  try {
    await pb.collection('users').authWithPassword(STRESS_USER.email, STRESS_USER.password)
    console.log('Removing the previous stress household...')
    await pb.collection('users').delete(pb.authStore.record!.id) // cascades to everything it owns
  } catch {
    // not there yet
  }
  pb.authStore.clear()
  await pb.collection('users').create({ ...STRESS_USER, passwordConfirm: STRESS_USER.password })
  await pb.collection('users').authWithPassword(STRESS_USER.email, STRESS_USER.password)

  const house = await pb.collection('houses').getFirstListItem('')
  await pb.collection('houses').update(house.id, {
    name: 'Stress Test House',
    address: '99 Example Road, Testville',
    setup_complete: true,
  })
  for (const space of STANDARD_SPACES) await pb.collection('spaces').create({ house: house.id, ...space })
  for (const name of ['Hallway', 'Landing', 'Study', 'Utility', 'Garden', 'Loft']) {
    await pb.collection('spaces').create({ house: house.id, name, type: 'room' })
  }
  const spaces = await pb.collection('spaces').getFullList()
  const rooms = spaces.filter((s) => s.type === 'room')
  const spaceIds = ['', ...spaces.map((s) => s.id)]

  const contactIds: string[] = [] // '' = no contact, as often as in CONTRACTORS
  for (const name of CONTRACTORS) {
    contactIds.push(name ? (await pb.collection('contacts').create({ house: house.id, business_name: name })).id : '')
  }

  const today = new Date()
  const entryIds: string[] = []
  console.log(`Creating ${SIZE.entries} records over ${YEARS} years...`)
  await inParallel(
    SIZE.entries,
    async () => {
      const date = new Date(today.getTime() - random() * YEARS * 365.25 * 86_400_000)
      const costed = random() < 0.4
      const record = await pb.collection('entries').create({
        house: house.id,
        space: pick(spaceIds),
        title: pick(TITLES),
        entry_date: `${date.toISOString().slice(0, 10)} 00:00:00.000Z`,
        category: pick(CATEGORIES),
        notes: pick(NOTES),
        cost: costed ? int(500, 250_000) / 100 : 0,
        contact: pick(contactIds),
      })
      entryIds.push(record.id)
    },
    'records',
  )

  console.log(`Creating ${SIZE.things} things and ${SIZE.measurements} measurements...`)
  await inParallel(
    SIZE.things,
    (i) =>
      pb.collection('items').create({
        house: house.id,
        space: pick(spaceIds),
        kind: pick(['appliance', 'finish', 'document'] as const),
        name: `Thing ${i + 1}`,
        details: { make: 'Example', model: `M-${i + 1}` },
      }),
    'things',
  )
  await inParallel(
    SIZE.measurements,
    (i) =>
      pb.collection('items').create({
        house: house.id,
        space: pick(rooms).id,
        kind: 'measurement',
        name: `Alcove ${i + 1}`,
        details: { width: int(30, 300), height: int(30, 300), depth: int(10, 80), unit: 'cm' },
      }),
    'measurements',
  )

  // A few distinct files, reused: what matters here is the number of attachment records.
  const photo = new Blob([makePhoto(['#E8C4B0', '#C25E3A'], 640, 480)], { type: 'image/png' })
  const pdf = new Blob([makePdf(['Receipt', 'Stress test'])], { type: 'application/pdf' })
  console.log(`Attaching ${SIZE.files} files...`)
  await inParallel(
    SIZE.files,
    (i) => {
      const isPhoto = i % 3 !== 0
      const form = new FormData()
      form.append('entry', pick(entryIds))
      form.append('file', isPhoto ? photo : pdf, isPhoto ? `photo-${i}.png` : `receipt-${i}.pdf`)
      form.append('file_name', isPhoto ? `photo-${i}.png` : `receipt-${i}.pdf`)
      form.append('file_type', isPhoto ? 'image' : 'pdf')
      form.append('file_size', String(isPhoto ? photo.size : pdf.size))
      return pb.collection('attachments').create(form)
    },
    'files',
  )

  const seconds = ((performance.now() - started) / 1000).toFixed(0)
  console.log(`\nDone in ${seconds}s. Log in as ${STRESS_USER.email} (password: the demo password).`)
}

await main()
