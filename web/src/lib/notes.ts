export type NoteBlock = { type: 'p'; lines: string[] } | { type: 'ul'; items: string[] }
export type NoteSpan = { text: string; href?: string }

const BULLET = /^\s*[-*•]\s+/

/** Plain-text notes → paragraphs and bullet lists. Blank lines split paragraphs. */
export function parseNotes(text: string): NoteBlock[] {
  const blocks: NoteBlock[] = []
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const last = blocks.at(-1)
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, '')
      if (last?.type === 'ul') last.items.push(item)
      else blocks.push({ type: 'ul', items: [item] })
    } else if (line.trim() === '') {
      blocks.push({ type: 'p', lines: [] })
    } else if (last?.type === 'p') {
      last.lines.push(line)
    } else {
      blocks.push({ type: 'p', lines: [line] })
    }
  }
  return blocks.filter((b) => (b.type === 'p' ? b.lines.length > 0 : true))
}

const URL_RE = /https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g

/** Split text into plain spans and http(s) link spans. */
export function linkify(text: string): NoteSpan[] {
  const spans: NoteSpan[] = []
  let last = 0
  for (const match of text.matchAll(URL_RE)) {
    if (match.index > last) spans.push({ text: text.slice(last, match.index) })
    spans.push({ text: match[0], href: match[0] })
    last = match.index + match[0].length
  }
  if (last < text.length) spans.push({ text: text.slice(last) })
  return spans
}
