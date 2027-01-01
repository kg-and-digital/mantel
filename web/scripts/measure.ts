// Times the app's main data requests for the stress household (`npm run seed:stress` first).
//   npm run measure                           (PocketBase on http://127.0.0.1:8090)
//   PB_URL=http://127.0.0.1:8093 npm run measure
// "Before" rows repeat how counts and spend were loaded before the SQL views, for comparison.

import PocketBase from 'pocketbase'
import { STRESS_USER } from './stress-user.ts'

const PB_URL = process.env.PB_URL ?? 'http://127.0.0.1:8090'
const RUNS = 7

const pb = new PocketBase(PB_URL)
pb.autoCancellation(false)
await pb.collection('users').authWithPassword(STRESS_USER.email, STRESS_USER.password)

async function time(label: string, request: () => Promise<unknown>) {
  const times: number[] = []
  let bytes = 0
  for (let i = 0; i < RUNS; i++) {
    const start = performance.now()
    const result = await request()
    times.push(performance.now() - start)
    bytes = JSON.stringify(result).length
  }
  times.sort((a, b) => a - b)
  return { request: label, 'median ms': Number(times[Math.floor(RUNS / 2)].toFixed(1)), 'JSON KB': Number((bytes / 1024).toFixed(1)) }
}

const entries = pb.collection('entries')

console.log(`${(await entries.getList(1, 1)).totalItems} records in the stress house. Median of ${RUNS} runs.\n`)
console.table([
  await time('Space counts, before (every record and thing)', () =>
    Promise.all([entries.getFullList({ fields: 'space' }), pb.collection('items').getFullList({ fields: 'space,kind' })]),
  ),
  await time('Space counts, now (space_counts view)', () => pb.collection('space_counts').getFullList()),
  await time('Spend, before (every costed record)', () =>
    entries.getFullList({ fields: 'cost,entry_date', filter: 'cost > 0' }),
  ),
  await time('Spend, now (spend_totals view)', () => pb.collection('spend_totals').getFullList({ fields: 'year,pence,costed' })),
  await time('Spend for one category, now', () =>
    pb.collection('spend_totals').getFullList({ fields: 'year,pence,costed', filter: 'category = "project"' }),
  ),
  await time('Timeline, first 50 with spaces and files', () =>
    entries.getList(1, 50, { sort: '-entry_date,-created', expand: 'space,attachments_via_entry' }),
  ),
  await time('Timeline, page 20 (records 951 to 1,000)', () =>
    entries.getList(20, 50, { sort: '-entry_date,-created', expand: 'space,attachments_via_entry' }),
  ),
  await time('Search "boiler", first 50', () =>
    entries.getList(1, 50, {
      sort: '-entry_date,-created',
      filter: pb.filter('(title ~ {:q} || notes ~ {:q} || contact.business_name ~ {:q} || contact.contact_name ~ {:q})', { q: 'boiler' }),
      expand: 'space,attachments_via_entry',
    }),
  ),
  await time('Search "boiler", spend (record by record)', () =>
    entries.getFullList({
      fields: 'cost,entry_date',
      filter: pb.filter('(title ~ {:q} || notes ~ {:q} || contact.business_name ~ {:q} || contact.contact_name ~ {:q}) && cost > 0', { q: 'boiler' }),
    }),
  ),
])
