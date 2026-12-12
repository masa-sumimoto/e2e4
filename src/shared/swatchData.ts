import { INTERVALS } from './notes'
import type { Chord, Quality } from './types'

/**
 * Where a swatch keeps its chord.
 *
 * Shared plugin data is scoped by a namespace we choose, not by the plugin id, so
 * swatches made with the development build keep working after the plugin is
 * published (and gets a new id). Other plugins can read it too, which is fine:
 * it only holds the chord.
 */
export const SWATCH_NAMESPACE = 'e2e4'
export const SWATCH_SHARED_KEY = 'chord'

/**
 * Private plugin data used before shared plugin data. Nothing reads swatches back
 * yet; decodeSwatch and these keys are kept for a future "load selected swatches
 * into the panel" feature.
 */
export const LEGACY_SWATCH_KEY = 'e2e4.chord'

export const SWATCH_VERSION = 1
type Stored = { v: typeof SWATCH_VERSION; chord: Chord }

export function encodeSwatch(chord: Chord): string {
  const stored: Stored = { v: SWATCH_VERSION, chord }
  return JSON.stringify(stored)
}

const isPitchClass = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 12
const isQuality = (q: unknown): q is Quality => typeof q === 'string' && q in INTERVALS

/** Reads stored swatch data; returns null for empty, malformed or unknown data. */
export function decodeSwatch(raw: string): Chord | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch (_e) {
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const { v, chord } = data as { v?: unknown; chord?: Record<string, unknown> }
  if (v !== SWATCH_VERSION || typeof chord !== 'object' || chord === null) return null
  const { root, quality, bass, label } = chord
  if (!isPitchClass(root) || !isQuality(quality) || typeof label !== 'string') return null
  if (bass !== undefined && !isPitchClass(bass)) return null
  return bass === undefined ? { root, quality, label } : { root, quality, bass, label }
}
