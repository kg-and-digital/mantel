import { describe, expect, it } from 'vitest'
import { failedFilesNote } from './useFileChanges'

describe('failedFilesNote', () => {
  it('says nothing when every file was added', () => {
    expect(failedFilesNote({ failed: 0, full: false })).toBe('')
  })

  it('asks for another try after a passing failure', () => {
    expect(failedFilesNote({ failed: 2, full: false })).toBe(' · 2 files need another try')
  })

  it('explains when the file space is full', () => {
    expect(failedFilesNote({ failed: 1, full: true })).toBe(" · Your logbook's 2 GB of file space is full, so 1 file wasn't added")
    expect(failedFilesNote({ failed: 3, full: true })).toMatch(/so 3 files weren't added$/)
  })
})
