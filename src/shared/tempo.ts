/**
 * Tempo -> time. The single place that turns BPM into milliseconds, so step
 * playback now and motion tokens later (v0.2) share one formula.
 */

export const MIN_BPM = 60
export const MAX_BPM = 200
export const DEFAULT_BPM = 120

/** One step of the sequencer lasts a half note (two beats). */
export const STEP_NOTE = 1 / 2

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_BPM
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))
}

/** Length of one beat (a quarter note) in ms. */
export function beatMs(bpm: number): number {
  return 60000 / clampBpm(bpm)
}

/**
 * Length of a note value in ms, where `note` is a fraction of a whole note:
 * 1/4 = quarter (one beat), 1/8 = eighth, 1/16 = sixteenth...
 */
export function noteMs(bpm: number, note: number): number {
  return beatMs(bpm) * 4 * note
}

/** How long each step lasts during step playback. */
export function stepMs(bpm: number): number {
  return noteMs(bpm, STEP_NOTE)
}
