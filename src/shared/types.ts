/** Pitch class: C = 0, C# = 1 ... B = 11. */
export type PitchClass = number

export type Quality =
  | 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4' | '7sus4'
  | '6' | 'm6' | 'maj7' | 'm7' | '7' | 'm7b5' | 'dim7'
  | 'add9' | '9' | 'maj9' | 'm9'

export type Chord = {
  root: PitchClass
  quality: Quality
  /** Slash-chord bass (e.g. the E in C/E). Omitted when the bass is the root. */
  bass?: PitchClass
  /** Normalised display name, e.g. "Bbm7" or "C/E". */
  label: string
}

/** Result of parsing one token of a progression. */
export type ChordToken =
  | { ok: true; token: string; chord: Chord }
  | { ok: false; token: string; error: ChordError }

/** Why a token failed, as a code; the UI turns it into words in the chosen language. */
export type ChordError =
  | { code: 'no-root' }
  | { code: 'unknown-quality'; suffix: string }
