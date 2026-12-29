// Seeds demo accounts into a LOCAL PocketBase. Re-running resets them.
//   npm run seed                       (PocketBase on http://127.0.0.1:8090)
//   PB_URL=http://127.0.0.1:8091 npm run seed
// Only the demo accounts in e2e/fixtures.ts are touched.

import { deflateSync } from 'node:zlib'
import PocketBase from 'pocketbase'
import { DEMO_USERS, fixtureDate, type FixtureFile, type FixtureUser } from '../e2e/fixtures.ts'

const PB_URL = process.env.PB_URL ?? 'http://127.0.0.1:8090'

const host = new URL(PB_URL).hostname
if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
  console.error(`Refusing to seed ${PB_URL}: demo data is for local PocketBase only.`)
  process.exit(1)
}

// --- Generated attachments -------------------------------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf: Buffer) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function hex(colour: string) {
  const n = parseInt(colour.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** A 1200×900 photo-like PNG: vertical gradient with a darker "horizon" band. */
function makePhoto([top, bottom]: [string, string], width = 1200, height = 900) {
  const a = hex(top)
  const b = hex(bottom)
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1)
    const band = y > height * 0.62 && y < height * 0.7 ? 0.82 : 1
    const row = y * (width * 3 + 1)
    raw[row] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const shade = band * (0.94 + 0.06 * Math.sin(x / 90))
      for (let c = 0; c < 3; c++) raw[row + 1 + x * 3 + c] = Math.round((a[c] + (b[c] - a[c]) * t) * shade)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/** A one-page A4 PDF with a heading and a few lines of Helvetica text. */
function makePdf(lines: string[]) {
  const esc = (s: string) => s.replace(/[\\()]/g, (m) => `\\${m}`)
  const [heading, ...rest] = lines
  const text = [`BT /F1 20 Tf 72 760 Td (${esc(heading)}) Tj`, ...rest.map((l) => `/F1 12 Tf 0 -30 Td (${esc(l)}) Tj`), 'ET'].join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf))
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xref = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf)
}

function makeFile(file: FixtureFile) {
  const bytes = file.kind === 'photo' ? makePhoto(file.colours ?? ['#E7E5E4', '#78716C']) : makePdf(file.lines ?? [file.name])
  const type = file.kind === 'photo' ? 'image/png' : 'application/pdf'
  return { blob: new Blob([bytes], { type }), size: bytes.length, type: file.kind === 'photo' ? 'image' : 'pdf' }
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
  await pb.collection('houses').update(house.id, user.house)

  for (const space of user.extraSpaces) {
    await pb.collection('spaces').create({ house: house.id, ...space })
  }
  const spaces = new Map((await pb.collection('spaces').getFullList()).map((s) => [s.name as string, s.id]))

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
      contractor_name: e.contractor ?? '',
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
  return { entries: user.entries.length, files }
}

try {
  await fetch(`${PB_URL}/api/health`)
} catch {
  console.error(`PocketBase isn't reachable at ${PB_URL}. Start it with \`npm run dev\` first.`)
  process.exit(1)
}

for (const user of DEMO_USERS) {
  const { entries, files } = await seedUser(user)
  console.log(`${user.email}  ${user.house.name}: ${entries} records, ${files} files`)
}
console.log(`\nLog in with either account; password: ${DEMO_USERS[0].password}`)
