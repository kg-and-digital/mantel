import { describe, expect, it } from 'vitest'
import { linkify, parseNotes } from './notes'

describe('parseNotes', () => {
  it('splits paragraphs and bullet lists', () => {
    expect(parseNotes('Replaced valve.\nSecond line\n\n- Part A\n* Part B\nAfter')).toEqual([
      { type: 'p', lines: ['Replaced valve.', 'Second line'] },
      { type: 'ul', items: ['Part A', 'Part B'] },
      { type: 'p', lines: ['After'] },
    ])
  })

  it('ignores extra blank lines', () => {
    expect(parseNotes('\n\nOne\n\n\n')).toEqual([{ type: 'p', lines: ['One'] }])
  })
})

describe('linkify', () => {
  it('turns http(s) URLs into links and leaves trailing punctuation as text', () => {
    expect(linkify('Manual at https://example.com/m.pdf.')).toEqual([
      { text: 'Manual at ' },
      { text: 'https://example.com/m.pdf', href: 'https://example.com/m.pdf' },
      { text: '.' },
    ])
  })

  it('does not link other schemes', () => {
    expect(linkify('javascript:alert(1)')).toEqual([{ text: 'javascript:alert(1)' }])
  })
})
