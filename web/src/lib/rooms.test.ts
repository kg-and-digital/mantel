import { describe, expect, it } from 'vitest'
import { feetAndInches, numbered, parseMetres, roomDetails, roomDraft, roomNameProblem, roomNames, roomSummary } from './rooms'

describe('room names from setup', () => {
  it('numbers bedrooms and bathrooms only when there is more than one', () => {
    expect(numbered('Bedroom', 0)).toEqual([])
    expect(numbered('Bedroom', 1)).toEqual(['Bedroom'])
    expect(numbered('Bedroom', 3)).toEqual(['Bedroom 1', 'Bedroom 2', 'Bedroom 3'])
  })

  it('lists counted rooms first, then picked and own rooms, without duplicates', () => {
    expect(roomNames(['Kitchen', 'Study'], 2, 1, [' Snug ', 'kitchen', ''])).toEqual([
      'Bedroom 1',
      'Bedroom 2',
      'Bathroom',
      'Kitchen',
      'Study',
      'Snug',
    ])
  })
})

describe('roomNameProblem', () => {
  it('needs a name for every room, each different', () => {
    expect(roomNameProblem(['Main bedroom', 'Kitchen'])).toBe('')
    expect(roomNameProblem(['Main bedroom', ' '])).toBe('Give every room a name.')
    expect(roomNameProblem(['Kitchen', 'kitchen '])).toMatch(/Two rooms are called "kitchen"/)
    expect(roomNameProblem(['Kitchen', 'Heating & Gas', 'kitchen'], 'spaces')).toMatch(/Two spaces are called "kitchen"/)
  })
})

describe('sizes in metres', () => {
  it('reads metres, allowing a trailing "m"', () => {
    expect(parseMetres('4.2')).toBe(4.2)
    expect(parseMetres(' 3.65 m')).toBe(3.65)
    expect(parseMetres('')).toBeNull()
    expect(parseMetres('four')).toBeNaN()
    expect(parseMetres('4.255')).toBeNaN()
    expect(parseMetres('0')).toBeNaN()
    expect(parseMetres('101')).toBeNaN()
  })

  it('shows feet and inches as estate agents do', () => {
    expect(feetAndInches(4.2)).toBe('13′9″')
    expect(feetAndInches(3.6)).toBe('11′10″')
    expect(feetAndInches(0.3048)).toBe('1′0″')
  })

  it('round-trips through the form, and explains a bad size', () => {
    const space = { length: 3, width: 2.5, height: 0 }
    expect(roomDetails(roomDraft(space))).toEqual({ details: space })
    expect(roomDetails({ ...roomDraft(space), width: 'wide' })).toMatchObject({ field: 'width' })
  })
})

describe('roomSummary', () => {
  it('gives size, area and ceiling with feet alongside', () => {
    expect(roomSummary({ length: 4.2, width: 3.6, height: 2.4 })).toBe(
      '4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²) · 2.40 m ceiling (7′10″)',
    )
  })

  it('leaves out what was not given', () => {
    expect(roomSummary({ length: 0, width: 0, height: 0 })).toBe('')
    expect(roomSummary({ length: 5, width: 0, height: 0 })).toBe('5.00 m (16′5″)')
    expect(roomSummary({ length: 0, width: 0, height: 2.4 })).toBe('2.40 m ceiling (7′10″)')
  })
})
