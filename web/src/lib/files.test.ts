import { describe, expect, it } from 'vitest'
import { checkFile, fileKind } from './files'
import { formatFileSize } from './format'

describe('checkFile', () => {
  it('accepts photos and PDFs up to 20 MB', () => {
    expect(checkFile({ type: 'image/jpeg', size: 3_000_000 })).toBeNull()
    expect(checkFile({ type: 'application/pdf', size: 20 * 1024 * 1024 })).toBeNull()
  })

  it('explains unsupported types and oversized files', () => {
    expect(checkFile({ type: 'image/heic', size: 10 })).toMatch(/JPG, PNG, WebP or PDF/)
    expect(checkFile({ type: 'image/png', size: 20 * 1024 * 1024 + 1 })).toMatch(/over 20 MB/)
  })
})

describe('fileKind', () => {
  it('classifies by mime type', () => {
    expect(fileKind('image/webp')).toBe('image')
    expect(fileKind('application/pdf')).toBe('pdf')
    expect(fileKind('text/plain')).toBe('other')
  })
})

describe('formatFileSize', () => {
  it('uses B, KB and MB', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(150 * 1024)).toBe('150 KB')
    expect(formatFileSize(2_516_582)).toBe('2.4 MB')
  })
})
