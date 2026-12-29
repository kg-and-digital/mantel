import { describe, expect, it } from 'vitest'
import { outputName, outputType, targetSize } from './images'

describe('targetSize', () => {
  it('caps the longest side and keeps the aspect ratio', () => {
    expect(targetSize(4032, 3024)).toEqual({ width: 2400, height: 1800 })
    expect(targetSize(3024, 4032)).toEqual({ width: 1800, height: 2400 })
  })

  it('never enlarges small images', () => {
    expect(targetSize(1200, 900)).toEqual({ width: 1200, height: 900 })
  })
})

describe('output format', () => {
  it('keeps PNG and converts everything else to JPEG', () => {
    expect(outputType('image/png')).toBe('image/png')
    expect(outputType('image/webp')).toBe('image/jpeg')
    expect(outputType('image/heic')).toBe('image/jpeg')
  })

  it('renames the extension to match', () => {
    expect(outputName('Boiler plate.HEIC', 'image/jpeg')).toBe('Boiler plate.jpg')
    expect(outputName('plan.v2.png', 'image/png')).toBe('plan.v2.png')
    expect(outputName('receipt', 'image/jpeg')).toBe('receipt.jpg')
  })
})
