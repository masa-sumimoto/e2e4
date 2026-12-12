import { noteMs } from './tempo'

/**
 * SPACE: one knob for reverb and a tempo-synced echo. Sound only — it never
 * touches the colors, so it is kept apart from Tone (which is sent to the canvas).
 * 0..1; the default leaves a little room around the chords.
 */
export const DEFAULT_SPACE = 0.25

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_SPACE)

export type SpaceMix = {
  dry: number // the direct sound
  reverb: number // level of the reverb return
  echo: number // level of the echo return
  feedback: number // how much of each echo feeds the next one
}

/** SPACE -> levels. The dry sound dips a little as the room grows, so the total stays even. */
export function spaceMix(space: number): SpaceMix {
  const s = clamp01(space)
  return {
    dry: 1 - 0.3 * s,
    reverb: 0.9 * Math.pow(s, 1.2),
    echo: 0.35 * s,
    feedback: 0.15 + 0.3 * s, // stays well below 1, so echoes always die away
  }
}

/** Echo time: an eighth note, so the repeats sit on the beat at any tempo. */
export function echoSeconds(bpm: number): number {
  return noteMs(bpm, 1 / 8) / 1000
}

/** Length of the generated reverb tail. */
export const REVERB_SECONDS = 2.4
