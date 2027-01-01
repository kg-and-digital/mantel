import { describe, expect, it } from 'vitest'
import { TILES, tileById, tileForEntry, tileValues, type FormValues } from './tiles'

const everything: FormValues = {
  routine: true,
  doneBy: 'someone',
  contact: 'c1',
  cost: 95,
  guaranteeUntil: '2031-01-01',
}

describe('tiles', () => {
  it('offers four helper tiles over three categories', () => {
    expect(TILES.map((t) => [t.id, t.category, t.routine])).toEqual([
      ['routine', 'maintenance', true],
      ['repair', 'maintenance', false],
      ['project', 'project', false],
      ['note', 'note', false],
    ])
  })

  it('opens an existing entry in the matching tile', () => {
    expect(tileForEntry({ category: 'maintenance', routine: true }).id).toBe('routine')
    expect(tileForEntry({ category: 'maintenance', routine: false }).id).toBe('repair')
    expect(tileForEntry({ category: 'project', routine: false }).id).toBe('project')
    expect(tileForEntry({ category: 'note', routine: false }).id).toBe('note')
  })

  it('ignores unknown tile ids', () => {
    expect(tileById('alteration')).toBeUndefined()
    expect(tileById(null)).toBeUndefined()
  })
})

describe('tileValues', () => {
  it('keeps maintenance fields, including routine and guarantee', () => {
    expect(tileValues('maintenance', everything)).toEqual({
      category: 'maintenance',
      routine: true,
      done_by: 'someone',
      contact: 'c1',
      cost: 95,
      details: { guarantee_until: '2031-01-01' },
    })
  })

  it('keeps project fields, never routine', () => {
    expect(tileValues('project', everything)).toEqual({
      category: 'project',
      routine: false,
      done_by: 'someone',
      contact: 'c1',
      cost: 95,
      details: { guarantee_until: '2031-01-01' },
    })
  })

  it('clears everything category-specific for a note', () => {
    expect(tileValues('note', everything)).toEqual({
      category: 'note',
      routine: false,
      done_by: '',
      contact: '',
      cost: null,
      details: null,
    })
  })

  it('drops the contact when I did the job myself', () => {
    expect(tileValues('maintenance', { ...everything, doneBy: 'me' }).contact).toBe('')
  })
})
