import { describe, expect, it } from 'vitest'
import { chordToHsl, chordToRgb } from './color'
import { NEUTRAL_TONE, applyTone, cutoffHz, normalizeTone, resonanceMakeup, resonanceQ } from './tone'
import type { Chord, Quality } from './types'

const c = (root: number, quality: Quality): Chord => ({ root, quality, label: '' })
const QUALITIES: Quality[] = ['maj7', 'm7', '7', 'm7b5', 'aug', 'sus4']

describe('applyTone (color)', () => {
  it('leaves the palette untouched at the centre', () => {
    for (const q of QUALITIES) {
      expect(chordToRgb(c(9, q), NEUTRAL_TONE)).toEqual(chordToRgb(c(9, q)))
    }
  })

  it('cutoff moves lightness, resonance moves saturation, the hue never moves', () => {
    const base = chordToHsl(c(2, 'm7'))
    const dark = applyTone(base, { cutoff: 0, resonance: 0.5 })
    const bright = applyTone(base, { cutoff: 1, resonance: 0.5 })
    const dull = applyTone(base, { cutoff: 0.5, resonance: 0 })
    const vivid = applyTone(base, { cutoff: 0.5, resonance: 1 })
    expect(dark.l).toBeLessThan(base.l)
    expect(bright.l).toBeGreaterThan(base.l)
    expect(dull.s).toBeLessThan(base.s)
    expect(vivid.s).toBeGreaterThan(base.s)
    for (const v of [dark, bright, dull, vivid]) expect(v.h).toBe(base.h)
    expect(dark.s).toBe(base.s) // each knob touches one axis only
    expect(vivid.l).toBe(base.l)
  })

  it('keeps every value in range and keeps the order between chord families', () => {
    for (const cutoff of [0, 0.25, 0.5, 0.75, 1]) {
      for (const resonance of [0, 0.5, 1]) {
        const tone = { cutoff, resonance }
        const major = chordToHsl(c(0, 'maj7'), tone)
        const minor = chordToHsl(c(0, 'm7'), tone)
        expect(minor.l).toBeLessThan(major.l) // minor stays darker than major
        for (const v of [major, minor]) {
          expect(v.l).toBeGreaterThanOrEqual(0.12)
          expect(v.l).toBeLessThanOrEqual(0.9)
          expect(v.s).toBeGreaterThanOrEqual(0)
          expect(v.s).toBeLessThanOrEqual(1)
        }
      }
    }
  })
})

describe('filter mapping (sound)', () => {
  it('sweeps the cutoff exponentially from low to high', () => {
    expect(cutoffHz(0)).toBeCloseTo(120)
    expect(cutoffHz(1)).toBeCloseTo(18000)
    expect(cutoffHz(0.5)).toBeGreaterThan(2500)
    expect(cutoffHz(0.5)).toBeLessThan(5000)
  })

  it('raises Q with resonance and offsets the extra level', () => {
    expect(resonanceQ(0)).toBeCloseTo(0.5)
    expect(resonanceQ(1)).toBeCloseTo(12)
    expect(resonanceMakeup(1)).toBeLessThan(resonanceMakeup(0))
    expect(resonanceMakeup(0)).toBeCloseTo(1)
  })
})

describe('normalizeTone', () => {
  it('fills gaps with the centre and clamps', () => {
    expect(normalizeTone(undefined)).toEqual(NEUTRAL_TONE)
    expect(normalizeTone({ cutoff: 2, resonance: Number.NaN })).toEqual({ cutoff: 1, resonance: 0.5 })
  })
})
