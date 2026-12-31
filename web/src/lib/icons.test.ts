import { Bath, BedDouble, DoorOpen, Droplets, Flame, Footprints, Sofa, Wrench } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { spaceIcon } from './icons'

describe('spaceIcon', () => {
  it('finds an icon from the words in a name, whatever it was renamed to', () => {
    expect(spaceIcon({ name: 'Main bedroom', type: 'room' })).toBe(BedDouble)
    expect(spaceIcon({ name: 'Bathroom 2', type: 'room' })).toBe(Bath)
    expect(spaceIcon({ name: 'Living Room', type: 'room' })).toBe(Sofa)
    expect(spaceIcon({ name: 'Stairs', type: 'room' })).toBe(Footprints)
    expect(spaceIcon({ name: 'Heating & Gas', type: 'system' })).toBe(Flame)
    expect(spaceIcon({ name: 'Water softener', type: 'system' })).toBe(Droplets)
  })

  it('falls back to a door for rooms and a wrench for systems', () => {
    expect(spaceIcon({ name: 'Boot room', type: 'room' })).toBe(DoorOpen)
    expect(spaceIcon({ name: 'Solar panels', type: 'system' })).toBe(Wrench)
  })
})
