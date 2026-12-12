import { NEUTRAL_TONE, applyTone, type Tone } from './tone'
import type { Chord, PitchClass, Quality } from './types'

export type Rgb = { r: number; g: number; b: number } // 0..1, Figma's format
export type Hsl = { h: number; s: number; l: number } // h: 0..360, s/l: 0..1

/**
 * Circle of fifths -> hue. Multiplying by 7 (a fifth is 7 semitones) reorders
 * C, C#, D... into C, G, D, A... so keys a fifth apart sit 30° apart on the wheel.
 */
export function hueOf(root: PitchClass): number {
  return ((root * 7) % 12) * 30
}

type Family = 'major' | 'minor' | 'dominant' | 'diminished' | 'augmented' | 'suspended'

const FAMILY: Record<Quality, Family> = {
  maj: 'major', '6': 'major', maj7: 'major', add9: 'major', maj9: 'major',
  min: 'minor', m6: 'minor', m7: 'minor', m9: 'minor',
  '7': 'dominant', '9': 'dominant',
  dim: 'diminished', dim7: 'diminished', m7b5: 'diminished',
  aug: 'augmented',
  sus2: 'suspended', sus4: 'suspended', '7sus4': 'suspended',
}

/** Chord family -> saturation / lightness: the "mood" of the chord as a tone. */
const TONE: Record<Family, { s: number; l: number }> = {
  major: { s: 0.62, l: 0.62 }, // open, bright
  minor: { s: 0.5, l: 0.42 }, // sunk a little
  dominant: { s: 0.78, l: 0.54 }, // tense, vivid
  diminished: { s: 0.3, l: 0.32 }, // unstable, dim
  augmented: { s: 0.7, l: 0.7 }, // floating, pale
  suspended: { s: 0.4, l: 0.58 }, // unresolved, neutral
}

/** The chord's color: hue from the root, tone from the family, then the Tone knobs. */
export function chordToHsl(chord: Chord, tone: Tone = NEUTRAL_TONE): Hsl {
  const family = TONE[FAMILY[chord.quality]]
  return applyTone({ h: hueOf(chord.root), s: family.s, l: family.l }, tone)
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  const [r, g, b] =
    hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] :
    hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]
  const m = l - c / 2
  return { r: r + m, g: g + m, b: b + m }
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const to = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')
  return '#' + to(r) + to(g) + to(b)
}

export function chordToRgb(chord: Chord, tone: Tone = NEUTRAL_TONE): Rgb {
  return hslToRgb(chordToHsl(chord, tone))
}

/** Text color that stays readable on top of the swatch (judged after the Tone knobs). */
export function labelColorFor(chord: Chord, tone: Tone = NEUTRAL_TONE): Rgb {
  return chordToHsl(chord, tone).l < 0.56 ? { r: 1, g: 1, b: 1 } : { r: 0.06, g: 0.06, b: 0.07 }
}
