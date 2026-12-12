import type { Hsl } from './color'

/**
 * Tone: a low-pass filter's two knobs, read by both the synth and the palette.
 * - cutoff    -> how bright the sound is, and how light the colors are
 * - resonance -> how sharp the sound is,  and how vivid the colors are
 * Both run 0..1, and 0.5 (the centre) leaves the palette exactly as the chord
 * families define it.
 */
export type Tone = { cutoff: number; resonance: number }

export const NEUTRAL_TONE: Tone = { cutoff: 0.5, resonance: 0.5 }

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5)

export function normalizeTone(tone: Partial<Tone> | undefined): Tone {
  return {
    cutoff: clamp01(tone?.cutoff ?? NEUTRAL_TONE.cutoff),
    resonance: clamp01(tone?.resonance ?? NEUTRAL_TONE.resonance),
  }
}

// ---- Color ----

/** Lightness stays inside this range, so swatches never turn pure black or white. */
const L_MIN = 0.12
const L_MAX = 0.9
/** How far a knob at either end moves a value towards its limit (0..1). */
const REACH = 0.8

/**
 * Moves `value` towards `low` or `high` by how far `knob` is from the centre.
 * The move is proportional to the room left, so the order between chord families
 * (minor darker than major, and so on) is kept at every knob position.
 */
function bend(value: number, knob: number, low: number, high: number): number {
  const amount = (knob - 0.5) * 2 * REACH // -REACH..REACH
  return amount >= 0 ? value + (high - value) * amount : value + (value - low) * amount
}

export function applyTone(base: Hsl, tone: Tone): Hsl {
  return {
    h: base.h, // the hue belongs to the key; tone never changes it
    s: bend(base.s, tone.resonance, 0, 1),
    l: bend(base.l, tone.cutoff, L_MIN, L_MAX),
  }
}

// ---- Sound ----

const HZ_MIN = 120
const HZ_MAX = 18000
/** Curve on the knob so the centre sits around 3.5 kHz: mellow, but not muffled. */
const CUTOFF_CURVE = 0.6

/** Cutoff knob -> low-pass frequency in Hz, on an exponential (musical) scale. */
export function cutoffHz(cutoff: number): number {
  return HZ_MIN * Math.pow(HZ_MAX / HZ_MIN, Math.pow(clamp01(cutoff), CUTOFF_CURVE))
}

const Q_MIN = 0.5
const Q_MAX = 12

/** Resonance knob -> filter Q, exponential so the low end stays fine-grained. */
export function resonanceQ(resonance: number): number {
  return Q_MIN * Math.pow(Q_MAX / Q_MIN, clamp01(resonance))
}

/** Gain that offsets the resonant peak, so turning resonance up does not just get louder. */
export function resonanceMakeup(resonance: number): number {
  return 1 / (1 + (resonanceQ(resonance) - Q_MIN) * 0.12)
}

/** 0..1 -> the 0..100 shown on the panel. */
export const toPercent = (v: number) => Math.round(clamp01(v) * 100)
