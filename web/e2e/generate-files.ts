// Generates demo attachments in code (no binary files in the repo).
// Used by the seed script and by end-to-end tests that upload files.

import { deflateSync } from 'node:zlib'
import type { FixtureFile } from './fixtures.ts'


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

/** A photo-like PNG: vertical gradient with a darker "horizon" band. `grain` (0–255) adds
 * random noise so it compresses like a real photo rather than a flat graphic. */
export function makePhoto([top, bottom]: [string, string], width = 1200, height = 900, grain = 0) {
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
      const noise = grain ? (Math.random() - 0.5) * grain : 0
      for (let c = 0; c < 3; c++) raw[row + 1 + x * 3 + c] = Math.max(0, Math.min(255, Math.round((a[c] + (b[c] - a[c]) * t) * shade + noise)))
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
export function makePdf(lines: string[]) {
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

export function makeFile(file: FixtureFile) {
  const bytes = file.kind === 'photo' ? makePhoto(file.colours ?? ['#E7E5E4', '#78716C']) : makePdf(file.lines ?? [file.name])
  const type = file.kind === 'photo' ? 'image/png' : 'application/pdf'
  return { blob: new Blob([bytes], { type }), size: bytes.length, type: file.kind === 'photo' ? 'image' : 'pdf' }
}
