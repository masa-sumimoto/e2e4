import { describe, expect, it } from 'vitest'
import { parseProgression } from './parse'
import { randomProgression, type Rng } from './random'

/** Plays back a fixed list of values, then repeats it. */
const sequence = (...values: number[]): Rng => {
  let i = 0
  return () => values[i++ % values.length]
}

/** Small deterministic PRNG (mulberry32) for sweeping many outputs. */
const seeded = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

describe('randomProgression', () => {
  it('builds I–V–vi–IV in C major as triads', () => {
    // mode: major, tonic: C, pattern: first, sevenths: no
    expect(randomProgression(sequence(0, 0, 0, 0.9))).toEqual({
      text: 'C G Am F',
      tonic: 'C',
      mode: 'major',
      pattern: 'I–V–vi–IV',
    })
  })

  it('builds i–VI–III–VII in A minor with sevenths', () => {
    // mode: minor (0.9), tonic: A (9/12), pattern: first, sevenths: yes
    expect(randomProgression(sequence(0.9, 9 / 12, 0, 0.1))).toEqual({
      text: 'Am7 Fmaj7 Cmaj7 G7',
      tonic: 'A',
      mode: 'minor',
      pattern: 'i–VI–III–VII',
    })
  })

  it('spells flat keys with flats', () => {
    // major, tonic Bb (10/12), I–V–vi–IV, triads
    expect(randomProgression(sequence(0, 10 / 12, 0, 0.9)).text).toBe('Bb F Gm Eb')
  })

  it('writes the Gb/F# key with sharps, so no Cb appears', () => {
    // major, tonic 6 (F#), I–V–vi–IV, triads
    expect(randomProgression(sequence(0, 6 / 12, 0, 0.9)).text).toBe('F# C# D#m B')
  })

  it('always produces four chords the parser accepts', () => {
    const rng = seeded(42)
    for (let n = 0; n < 500; n++) {
      const { text } = randomProgression(rng)
      const tokens = parseProgression(text)
      expect(tokens).toHaveLength(4)
      expect(tokens.every((t) => t.ok)).toBe(true)
    }
  })
})
