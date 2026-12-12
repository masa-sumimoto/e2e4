import { describe, expect, it } from 'vitest'
import { chordToHsl, hslToRgb, hueOf, rgbToHex } from './color'
import type { Chord } from './types'

const c = (root: number, quality: Chord['quality']): Chord => ({ root, quality, label: '' })

describe('hueOf (circle of fifths)', () => {
  it('puts C at 0° and each fifth 30° further', () => {
    expect(hueOf(0)).toBe(0) // C
    expect(hueOf(7)).toBe(30) // G
    expect(hueOf(2)).toBe(60) // D
    expect(hueOf(5)).toBe(330) // F: a fifth below C
  })

  it('gives all 12 pitch classes distinct hues', () => {
    const hues = Array.from({ length: 12 }, (_, pc) => hueOf(pc))
    expect(new Set(hues).size).toBe(12)
  })
})

describe('chordToHsl', () => {
  it('keeps the hue for the root and changes tone by family', () => {
    const major = chordToHsl(c(9, 'maj7'))
    const minor = chordToHsl(c(9, 'm7'))
    expect(major.h).toBe(minor.h)
    expect(minor.l).toBeLessThan(major.l)
  })
})

describe('hslToRgb / rgbToHex', () => {
  it('converts primaries', () => {
    expect(rgbToHex(hslToRgb({ h: 0, s: 1, l: 0.5 }))).toBe('#ff0000')
    expect(rgbToHex(hslToRgb({ h: 120, s: 1, l: 0.5 }))).toBe('#00ff00')
    expect(rgbToHex(hslToRgb({ h: 240, s: 1, l: 0.5 }))).toBe('#0000ff')
  })

  it('handles greys and wraps the hue', () => {
    expect(rgbToHex(hslToRgb({ h: 0, s: 0, l: 0.5 }))).toBe('#808080')
    expect(rgbToHex(hslToRgb({ h: 360, s: 1, l: 0.5 }))).toBe('#ff0000')
  })
})
