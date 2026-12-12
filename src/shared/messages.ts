import type { Chord } from './types'

/** UI (iframe) -> sandbox (code.ts) */
export type UiToCode =
  | { type: 'resize'; height: number }
  | { type: 'create-swatches'; chords: Chord[]; source: string }
  | { type: 'set-play-mode'; on: boolean }

/** Sandbox (code.ts) -> UI (iframe) */
export type CodeToUi =
  | { type: 'play'; chord: Chord; trigger: 'selection' }
  | { type: 'status'; text: string }

/** Key and version of the chord stored on each swatch with setPluginData. */
export const SWATCH_KEY = 'e2e4.chord'
export const SWATCH_VERSION = 1
export type StoredChord = { v: typeof SWATCH_VERSION; chord: Chord }
