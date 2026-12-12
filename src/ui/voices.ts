import { chordToMidi, midiToHz } from '../shared/notes'
import type { Chord } from '../shared/types'

/**
 * Voices: three ways to sound the same chord. Sound only — like SPACE, a voice
 * never changes the colors. Each voice schedules its notes into `out` (the shared
 * filter), so CUT / RES / SPACE work on every voice.
 *
 * `trim` evens out the loudness between voices (measured: see the commit notes).
 */
export type Voice = 'soft' | 'pad' | 'bell'
export const VOICES: readonly Voice[] = ['soft', 'pad', 'bell']
export const DEFAULT_VOICE: Voice = 'soft'

type Schedule = (ctx: BaseAudioContext, out: AudioNode, chord: Chord, now: number, ringSec: number, peak: number) => void

/** An envelope on a fresh gain node: rise to `peak` in `attack`, fall away by `end`. */
function envelope(ctx: BaseAudioContext, out: AudioNode, now: number, attack: number, end: number, peak: number): GainNode {
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, now)
  env.gain.exponentialRampToValueAtTime(peak, now + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, end)
  env.connect(out)
  return env
}

function tone(ctx: BaseAudioContext, into: AudioNode, type: OscillatorType, hz: number, level: number, start: number, stop: number, detuneCents = 0): void {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.value = hz
  osc.detune.value = detuneCents
  const gain = ctx.createGain()
  gain.gain.value = level
  osc.connect(gain)
  gain.connect(into)
  osc.start(start)
  osc.stop(stop)
}

/** Soft: a round sine bass and soft triangle voices, slightly strummed. The original sound. */
const soft: Schedule = (ctx, out, chord, now, ringSec, peak) => {
  const end = now + ringSec
  const env = envelope(ctx, out, now, 0.03, end, peak * TRIM.soft)
  chordToMidi(chord).forEach((midi, i) => {
    tone(ctx, env, i === 0 ? 'sine' : 'triangle', midiToHz(midi), i === 0 ? 0.55 : 0.24, now + i * 0.022, end + 0.1)
  })
}

/** Pad: pairs of slightly detuned saws, swelling in slowly. Rich in overtones, so the filter shows. */
const pad: Schedule = (ctx, out, chord, now, ringSec, peak) => {
  const ring = Math.max(ringSec, 1.2) // a pad needs time to bloom
  const end = now + ring
  const env = envelope(ctx, out, now, Math.min(0.35, ring * 0.3), end, peak * TRIM.pad)
  chordToMidi(chord).forEach((midi, i) => {
    const hz = midiToHz(midi)
    if (i === 0) {
      tone(ctx, env, 'sine', hz, 0.5, now, end + 0.1)
    } else {
      tone(ctx, env, 'sawtooth', hz, 0.1, now, end + 0.1, -8)
      tone(ctx, env, 'sawtooth', hz, 0.1, now, end + 0.1, 8)
    }
  })
}

/** Bell: sines with the inharmonic partials of a bell, a fast strike and a long ring. */
const bell: Schedule = (ctx, out, chord, now, ringSec, peak) => {
  const end = now + Math.min(3, ringSec * 1.4)
  chordToMidi(chord).forEach((midi, i) => {
    const start = now + i * 0.035 // a gentle arpeggio
    const hz = midiToHz(midi) * (i === 0 ? 1 : 2) // upper voices an octave up: glassy
    const env = envelope(ctx, out, start, 0.005, end, peak * TRIM.bell * (i === 0 ? 1 : 0.8))
    tone(ctx, env, 'sine', hz, 0.6, start, end + 0.1)
    tone(ctx, env, 'sine', hz * 2.76, 0.18, start, start + 0.6) // bright strike, dies early
    tone(ctx, env, 'sine', hz * 5.4, 0.07, start, start + 0.25)
  })
}

/** Loudness trims, measured with OfflineAudioContext so the voices sit level. */
const TRIM: Record<Voice, number> = { soft: 1, pad: 1.2, bell: 0.45 }

const SCHEDULES: Record<Voice, Schedule> = { soft, pad, bell }

export function scheduleChord(ctx: BaseAudioContext, out: AudioNode, chord: Chord, voice: Voice, now: number, ringSec: number, peak: number): void {
  SCHEDULES[voice](ctx, out, chord, now, ringSec, peak)
}
