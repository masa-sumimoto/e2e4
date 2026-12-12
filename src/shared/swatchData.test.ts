import { describe, expect, it } from 'vitest'
import { decodeSwatch, encodeSwatch } from './swatchData'
import type { Chord } from './types'

describe('encodeSwatch / decodeSwatch', () => {
  it('round-trips a chord', () => {
    const chord: Chord = { root: 9, quality: 'm7', label: 'Am7' }
    expect(decodeSwatch(encodeSwatch(chord))).toEqual(chord)
  })

  it('keeps a slash bass', () => {
    const chord: Chord = { root: 0, quality: 'maj', bass: 4, label: 'C/E' }
    expect(decodeSwatch(encodeSwatch(chord))).toEqual(chord)
  })

  it('reads data written by v0.1 (same shape under the old private key)', () => {
    expect(decodeSwatch('{"v":1,"chord":{"root":7,"quality":"7","label":"G7"}}')).toEqual({
      root: 7,
      quality: '7',
      label: 'G7',
    })
  })

  it('rejects empty, malformed or unknown data instead of throwing', () => {
    expect(decodeSwatch('')).toBeNull()
    expect(decodeSwatch('not json')).toBeNull()
    expect(decodeSwatch('null')).toBeNull()
    expect(decodeSwatch('{"v":2,"chord":{"root":0,"quality":"maj","label":"C"}}')).toBeNull()
    expect(decodeSwatch('{"v":1,"chord":{"root":12,"quality":"maj","label":"C"}}')).toBeNull()
    expect(decodeSwatch('{"v":1,"chord":{"root":0,"quality":"wow","label":"C"}}')).toBeNull()
    expect(decodeSwatch('{"v":1,"chord":{"root":0,"quality":"maj"}}')).toBeNull()
    expect(decodeSwatch('{"v":1,"chord":{"root":0,"quality":"maj","bass":1.5,"label":"C"}}')).toBeNull()
  })
})
