import type { Chord, ChordToken, PitchClass, Quality } from './types'

export const MAX_CHORDS = 16

const LETTER: Record<string, PitchClass> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Every spelling we accept after the root, mapped to one canonical quality. */
const SUFFIX: Record<string, Quality> = {
  '': 'maj', maj: 'maj', M: 'maj',
  m: 'min', min: 'min', '-': 'min',
  dim: 'dim', '°': 'dim', o: 'dim',
  aug: 'aug', '+': 'aug',
  sus2: 'sus2', sus4: 'sus4', sus: 'sus4',
  '7sus4': '7sus4', '7sus': '7sus4',
  '6': '6', m6: 'm6', min6: 'm6',
  maj7: 'maj7', M7: 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', ma7: 'maj7',
  m7: 'm7', min7: 'm7', '-7': 'm7',
  '7': '7',
  m7b5: 'm7b5', min7b5: 'm7b5', '-7b5': 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5',
  dim7: 'dim7', '°7': 'dim7', o7: 'dim7',
  add9: 'add9', '9': '9',
  maj9: 'maj9', M9: 'maj9',
  m9: 'm9', min9: 'm9',
}

/** How each quality is written in a normalised label. */
const CANONICAL: Record<Quality, string> = {
  maj: '', min: 'm', dim: 'dim', aug: 'aug', sus2: 'sus2', sus4: 'sus4', '7sus4': '7sus4',
  '6': '6', m6: 'm6', maj7: 'maj7', m7: 'm7', '7': '7', m7b5: 'm7b5', dim7: 'dim7',
  add9: 'add9', '9': '9', maj9: 'maj9', m9: 'm9',
}

// Root letter, optional accidental, the rest (quality), optional "/bass".
// "b" right after the letter is always a flat: no quality starts with "b".
const CHORD_RE = /^([A-Ga-g])([#b♯♭]?)(.*?)(?:\/([A-Ga-g])([#b♯♭]?))?$/

function pitchOf(letter: string, accidental: string): PitchClass {
  const base = LETTER[letter.toUpperCase()]
  const shift = accidental === '#' || accidental === '♯' ? 1 : accidental === 'b' || accidental === '♭' ? -1 : 0
  return (base + shift + 12) % 12
}

function spell(letter: string, accidental: string): string {
  const acc = accidental === '♯' ? '#' : accidental === '♭' ? 'b' : accidental
  return letter.toUpperCase() + acc
}

export function parseChord(token: string): ChordToken {
  const match = CHORD_RE.exec(token)
  if (!match) return { ok: false, token, reason: 'Start with a note name (A–G)' }

  const [, letter, accidental, suffix, bassLetter, bassAccidental] = match
  const quality = SUFFIX[suffix]
  if (quality === undefined) return { ok: false, token, reason: `Unknown chord type "${suffix}"` }

  const root = pitchOf(letter, accidental)
  let label = spell(letter, accidental) + CANONICAL[quality]
  const chord: Chord = { root, quality, label }

  if (bassLetter) {
    const bass = pitchOf(bassLetter, bassAccidental ?? '')
    if (bass !== root) {
      chord.bass = bass
      label += '/' + spell(bassLetter, bassAccidental ?? '')
    }
  }
  chord.label = label
  return { ok: true, token, chord }
}

/**
 * Splits a progression such as "Am7 - F | C, G/B" into tokens.
 * Whitespace, commas, bars and dashes separate chords; a lone "-" is a separator,
 * while "-" inside a token (C-7) still means minor.
 */
export function splitProgression(text: string): string[] {
  return text
    .split(/[\s,|–—]+/)
    .filter((t) => t !== '' && t !== '-')
    .slice(0, MAX_CHORDS)
}

export function parseProgression(text: string): ChordToken[] {
  return splitProgression(text).map(parseChord)
}
