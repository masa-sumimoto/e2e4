import type { Chord, Quality } from './types'

/** Semitones above the root for each quality. */
export const INTERVALS: Record<Quality, number[]> = {
  maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
  sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10],
  '6': [0, 4, 7, 9], m6: [0, 3, 7, 9],
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9],
  add9: [0, 4, 7, 14], '9': [0, 4, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14],
}

/** MIDI note of E2: the lowest open string of a guitar, and the "e2" in e2e4. */
export const E2 = 40
const E3 = 52

/** Lifts a pitch class into the octave that starts at `floor`. */
function above(floor: number, pitchClass: number): number {
  return floor + ((pitchClass - (floor % 12) + 12) % 12)
}

/**
 * MIDI notes to play: one bass note in the E2 octave (E2..D#3), then the chord
 * tones voiced upward from the E3 octave.
 */
export function chordToMidi(chord: Chord): number[] {
  const bass = above(E2, chord.bass ?? chord.root)
  const upperRoot = above(E3, chord.root)
  return [bass, ...INTERVALS[chord.quality].map((i) => upperRoot + i)]
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}
