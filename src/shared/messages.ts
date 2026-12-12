import type { Lang, MessageKey, Params } from './i18n'
import type { Chord } from './types'

/** UI (iframe) -> sandbox (code.ts) */
export type UiToCode =
  | { type: 'resize'; height: number }
  | { type: 'create-swatches'; chords: Chord[]; source: string }
  | { type: 'set-play-mode'; on: boolean }
  | { type: 'set-lang'; lang: Lang }

/** Sandbox (code.ts) -> UI (iframe) */
export type CodeToUi =
  | { type: 'play'; chord: Chord; trigger: 'selection' }
  | { type: 'status'; key: MessageKey; params?: Params } // worded by the UI in its language
  | { type: 'init'; lang: Lang | null } // the saved language, if any

/** Key and version of the chord stored on each swatch with setPluginData. */
export const SWATCH_KEY = 'e2e4.chord'
export const SWATCH_VERSION = 1
/** clientStorage key for the chosen language. */
export const LANG_KEY = 'e2e4.lang'

export type StoredChord = { v: typeof SWATCH_VERSION; chord: Chord }
