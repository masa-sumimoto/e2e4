import { chordToRgb, hueOf, labelColorFor, rgbToHex } from '../shared/color'
import type { MessageKey, Params } from '../shared/i18n'
import { stepMs } from '../shared/tempo'
import type { Tone } from '../shared/tone'
import type { Chord, PitchClass, Quality } from '../shared/types'

/**
 * The in-plugin guide. Every diagram is drawn from the same functions that color
 * the pads (color.ts, tone.ts, tempo.ts), so the guide can never drift from the
 * real rules.
 */

type T = (key: MessageKey, params?: Params) => string

const NOTE_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F#', 'G', 'A♭', 'A', 'B♭', 'B']
/** Examples use F: its hue (330°) sits close to the brand magenta. */
const EXAMPLE_ROOT: PitchClass = 5

const chord = (root: PitchClass, quality: Quality, label: string): Chord => ({ root, quality, label })
const fill = (c: Chord, tone?: Tone) => rgbToHex(chordToRgb(c, tone))
const ink = (c: Chord, tone?: Tone) => rgbToHex(labelColorFor(c, tone))

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function section(num: string, title: string, body: string): HTMLElement {
  const s = el('section', 'guide-section')
  const label = el('div', 'label')
  label.append(el('span', 'num', num), el('span', undefined, title))
  s.append(label, el('p', 'guide-text', body))
  return s
}

function chip(c: Chord, tone?: Tone, text = c.label): HTMLElement {
  const node = el('span', 'guide-chip', text)
  node.style.background = fill(c, tone)
  node.style.color = ink(c, tone)
  return node
}

/** 12 roots around the circle of fifths, each in its own hue. */
function fifthsWheel(): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg'
  const size = 208
  const mid = size / 2
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`)
  svg.setAttribute('class', 'guide-wheel')
  svg.setAttribute('aria-hidden', 'true')
  const ring = document.createElementNS(NS, 'circle')
  ring.setAttribute('cx', String(mid))
  ring.setAttribute('cy', String(mid))
  ring.setAttribute('r', '78')
  ring.setAttribute('class', 'guide-wheel-ring')
  svg.append(ring)
  for (let step = 0; step < 12; step++) {
    const root = ((step * 7) % 12) as PitchClass // C, G, D, A, ...
    const c = chord(root, 'maj', NOTE_NAMES[root])
    const angle = ((hueOf(root) - 90) * Math.PI) / 180 // the hue is the angle
    const x = mid + Math.cos(angle) * 78
    const y = mid + Math.sin(angle) * 78
    const dot = document.createElementNS(NS, 'circle')
    dot.setAttribute('cx', x.toFixed(1))
    dot.setAttribute('cy', y.toFixed(1))
    dot.setAttribute('r', '15')
    dot.setAttribute('fill', fill(c))
    const name = document.createElementNS(NS, 'text')
    name.setAttribute('x', x.toFixed(1))
    name.setAttribute('y', (y + 4).toFixed(1))
    name.setAttribute('fill', ink(c))
    name.setAttribute('class', 'guide-wheel-name')
    name.textContent = c.label
    svg.append(dot, name)
  }
  const center = document.createElementNS(NS, 'text')
  center.setAttribute('x', String(mid))
  center.setAttribute('y', String(mid + 4))
  center.setAttribute('class', 'guide-wheel-center')
  center.textContent = '+5th ↻'
  svg.append(center)
  return svg
}

const FAMILIES: { quality: Quality; suffix: string; name: MessageKey; mood: MessageKey }[] = [
  { quality: 'maj', suffix: '', name: 'famMajor', mood: 'famMajorMood' },
  { quality: 'min', suffix: 'm', name: 'famMinor', mood: 'famMinorMood' },
  { quality: '7', suffix: '7', name: 'famDominant', mood: 'famDominantMood' },
  { quality: 'dim', suffix: 'dim', name: 'famDiminished', mood: 'famDiminishedMood' },
  { quality: 'aug', suffix: 'aug', name: 'famAugmented', mood: 'famAugmentedMood' },
  { quality: 'sus4', suffix: 'sus4', name: 'famSuspended', mood: 'famSuspendedMood' },
]

function familyGrid(t: T): HTMLElement {
  const grid = el('div', 'guide-families')
  for (const f of FAMILIES) {
    const c = chord(EXAMPLE_ROOT, f.quality, 'F' + f.suffix)
    const card = el('div', 'guide-family')
    const words = el('div', 'guide-family-words')
    words.append(el('strong', undefined, t(f.name)), el('span', undefined, t(f.mood)))
    card.append(chip(c), words)
    grid.append(card)
  }
  return grid
}

/** The same chord at CUT 0 / 50 / 100 (across) and RES 100 / 50 / 0 (down). */
function toneMatrix(t: T): HTMLElement {
  const wrap = el('div', 'guide-matrix')
  const c = chord(EXAMPLE_ROOT, 'maj7', 'Fmaj7')
  const levels = [0, 0.5, 1]
  const grid = el('div', 'guide-matrix-grid')
  for (const resonance of [...levels].reverse()) {
    for (const cutoff of levels) {
      const cell = chip(c, { cutoff, resonance }, cutoff === 0.5 && resonance === 0.5 ? '50/50' : '')
      cell.classList.add('guide-matrix-cell')
      cell.title = `CUT ${cutoff * 100} · RES ${resonance * 100}`
      grid.append(cell)
    }
  }
  wrap.append(el('span', 'guide-axis guide-axis-y', t('helpAxisRes')), grid, el('span', 'guide-axis guide-axis-x', t('helpAxisCut')))
  return wrap
}

function tempoTable(t: T): HTMLElement {
  const table = el('div', 'guide-tempo')
  for (const bpm of [60, 120, 180]) {
    const row = el('div', 'guide-tempo-row')
    row.append(el('span', undefined, `${bpm} BPM`), el('span', 'guide-tempo-ms', t('helpStepMs', { ms: Math.round(stepMs(bpm)) })))
    table.append(row)
  }
  return table
}

/** Rebuilds the guide in the current language. */
export function renderGuide(container: HTMLElement, t: T): void {
  const intro = el('section', 'guide-section')
  intro.append(el('p', 'guide-lead', t('helpLead')))
  const steps = el('ol', 'guide-steps')
  for (const key of ['helpStep1', 'helpStep2', 'helpStep3'] as const) steps.append(el('li', undefined, t(key)))
  intro.append(steps, el('p', 'guide-text guide-outro', t('helpOutro')))

  const hue = section('01', t('helpHueTitle'), t('helpHueBody'))
  hue.append(fifthsWheel())

  const families = section('02', t('helpFamilyTitle'), t('helpFamilyBody'))
  families.append(familyGrid(t))

  const tone = section('03', t('helpToneTitle'), t('helpToneBody'))
  tone.append(toneMatrix(t), el('p', 'guide-text guide-note', t('helpSoundOnly')))

  const tempo = section('04', t('helpTempoTitle'), t('helpTempoBody'))
  tempo.append(tempoTable(t))

  const name = section('05', t('helpNameTitle'), t('helpNameBody'))
  const brand = el('div', 'guide-brand')
  const swatch = el('span', 'guide-brand-swatch')
  brand.append(swatch, el('code', undefined, '#E2E4 → #EE22EE'))
  name.append(brand)

  container.replaceChildren(intro, hue, families, tone, tempo, name)
}
