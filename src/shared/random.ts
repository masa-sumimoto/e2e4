import type { Quality } from './types'

/** Returns a number in [0, 1). Injected so tests can be deterministic. */
export type Rng = () => number

export type Mode = 'major' | 'minor'

type Pattern = { name: string; degrees: number[] }

// Scale-degree indexes (0 = I / i). Well-worn progressions that sound good in any key,
// so a random pick never comes out as noise.
const PATTERNS: Record<Mode, Pattern[]> = {
  major: [
    { name: 'I–V–vi–IV', degrees: [0, 4, 5, 3] },
    { name: 'vi–IV–I–V', degrees: [5, 3, 0, 4] },
    { name: 'I–vi–IV–V', degrees: [0, 5, 3, 4] },
    { name: 'IV–V–iii–vi', degrees: [3, 4, 2, 5] }, // the "royal road" of J-pop
    { name: 'ii–V–I–vi', degrees: [1, 4, 0, 5] },
    { name: 'I–IV–ii–V', degrees: [0, 3, 1, 4] },
  ],
  minor: [
    { name: 'i–VI–III–VII', degrees: [0, 5, 2, 6] },
    { name: 'i–iv–VII–III', degrees: [0, 3, 6, 2] },
    { name: 'i–VII–VI–VII', degrees: [0, 6, 5, 6] },
    { name: 'i–iv–v–i', degrees: [0, 3, 4, 0] },
    { name: 'VI–VII–i–i', degrees: [5, 6, 0, 0] },
  ],
}

const SCALE: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10], // natural minor
}

const TRIADS: Record<Mode, Quality[]> = {
  major: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  minor: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
}

const SEVENTHS: Record<Mode, Quality[]> = {
  major: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'],
  minor: ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'],
}

const SUFFIX: Partial<Record<Quality, string>> = {
  maj: '', min: 'm', dim: 'dim', maj7: 'maj7', m7: 'm7', '7': '7', m7b5: 'm7b5',
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
/** Major keys written with flats: F Bb Eb Ab Db. Gb is written as F# (Gb major would need Cb). */
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1])

export type RandomProgression = {
  text: string // e.g. "Am7 Fmaj7 Cmaj7 G7" — goes straight into the input
  tonic: string // e.g. "A" (spelled to match the chords)
  mode: Mode // the UI words it ("A minor" / "A マイナー")
  pattern: string // e.g. "i–VI–III–VII"
}

const pick = <T>(rng: Rng, list: T[]): T => list[Math.floor(rng() * list.length) % list.length]

export function randomProgression(rng: Rng = Math.random): RandomProgression {
  const mode: Mode = rng() < 0.55 ? 'major' : 'minor'
  const tonic = Math.floor(rng() * 12) % 12
  const pattern = pick(rng, PATTERNS[mode])
  const sevenths = rng() < 0.5

  // A minor key is spelled like its relative major (three semitones up).
  const relativeMajor = mode === 'major' ? tonic : (tonic + 3) % 12
  const names = FLAT_MAJOR_KEYS.has(relativeMajor) ? FLAT_NAMES : SHARP_NAMES

  const chords = pattern.degrees.map((degree) => {
    const root = (tonic + SCALE[mode][degree]) % 12
    const quality = (sevenths ? SEVENTHS : TRIADS)[mode][degree]
    return names[root] + SUFFIX[quality]
  })

  return { text: chords.join(' '), tonic: names[tonic], mode, pattern: pattern.name }
}
