import { describe, expect, it } from 'vitest'
import { E2, chordToMidi, midiToHz } from './notes'
import type { Chord } from './types'

const c = (root: number, quality: Chord['quality'], bass?: number): Chord => ({ root, quality, bass, label: '' })

describe('chordToMidi', () => {
  it('voices Cmaj7 as a bass note plus chord tones', () => {
    // C3 bass, then C4 E4 G4 B4
    expect(chordToMidi(c(0, 'maj7'))).toEqual([48, 60, 64, 67, 71])
  })

  it('keeps the bass inside the E2 octave', () => {
    for (let pc = 0; pc < 12; pc++) {
      const [bass] = chordToMidi(c(pc, 'maj'))
      expect(bass).toBeGreaterThanOrEqual(E2)
      expect(bass).toBeLessThan(E2 + 12)
    }
    expect(chordToMidi(c(4, 'min'))[0]).toBe(E2) // E minor sits on the open low E
  })

  it('uses the slash bass when present', () => {
    expect(chordToMidi(c(0, 'maj', 4))[0]).toBe(E2) // C/E
  })
})

describe('midiToHz', () => {
  it('tunes A4 to 440 Hz', () => {
    expect(midiToHz(69)).toBe(440)
    expect(midiToHz(81)).toBeCloseTo(880)
  })
})
