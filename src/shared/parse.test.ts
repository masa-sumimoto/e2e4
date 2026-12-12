import { describe, expect, it } from 'vitest'
import { MAX_CHORDS, parseChord, parseProgression, splitProgression } from './parse'

const chord = (token: string) => {
  const result = parseChord(token)
  if (!result.ok) throw new Error(`expected ${token} to parse: ${result.error.code}`)
  return result.chord
}

describe('parseChord', () => {
  it('parses plain triads', () => {
    expect(chord('C')).toEqual({ root: 0, quality: 'maj', label: 'C' })
    expect(chord('Am')).toEqual({ root: 9, quality: 'min', label: 'Am' })
  })

  it('handles sharps and flats, including unicode accidentals', () => {
    expect(chord('F#m7')).toMatchObject({ root: 6, quality: 'm7', label: 'F#m7' })
    expect(chord('Bb')).toMatchObject({ root: 10, quality: 'maj', label: 'Bb' })
    expect(chord('E♭maj7')).toMatchObject({ root: 3, quality: 'maj7', label: 'Ebmaj7' })
    expect(chord('Cb')).toMatchObject({ root: 11 }) // wraps below C
  })

  it('normalises alternative spellings to one label', () => {
    expect(chord('CM7').label).toBe('Cmaj7')
    expect(chord('CΔ').label).toBe('Cmaj7')
    expect(chord('C-7').label).toBe('Cm7')
    expect(chord('Bø').label).toBe('Bm7b5')
    expect(chord('Csus').label).toBe('Csus4')
    expect(chord('G7sus').label).toBe('G7sus4')
  })

  it('accepts a lowercase root', () => {
    expect(chord('am7')).toMatchObject({ root: 9, quality: 'm7', label: 'Am7' })
  })

  it('parses slash chords and drops a redundant bass', () => {
    expect(chord('C/E')).toEqual({ root: 0, quality: 'maj', bass: 4, label: 'C/E' })
    expect(chord('Dm7/G')).toMatchObject({ root: 2, quality: 'm7', bass: 7, label: 'Dm7/G' })
    expect(chord('C/C')).toEqual({ root: 0, quality: 'maj', label: 'C' })
  })

  it('reports why a token is invalid', () => {
    expect(parseChord('H7')).toMatchObject({ ok: false, error: { code: 'no-root' } })
    expect(parseChord('Cxyz')).toMatchObject({ ok: false, error: { code: 'unknown-quality', suffix: 'xyz' } })
  })
})

describe('splitProgression', () => {
  it('splits on spaces, commas, bars and dashes', () => {
    expect(splitProgression('Am7 - F | C, G/B – Em')).toEqual(['Am7', 'F', 'C', 'G/B', 'Em'])
  })

  it('keeps "-" inside a token as minor', () => {
    expect(splitProgression('C-7 F7')).toEqual(['C-7', 'F7'])
  })

  it('ignores empty input and caps the length', () => {
    expect(splitProgression('   ')).toEqual([])
    expect(splitProgression('C '.repeat(40))).toHaveLength(MAX_CHORDS)
  })
})

describe('parseProgression', () => {
  it('returns one result per token, valid or not', () => {
    const results = parseProgression('Am F H C')
    expect(results.map((r) => r.ok)).toEqual([true, true, false, true])
  })
})
