import { chordToRgb, labelColorFor, rgbToHex } from '../shared/color'
import { describeError, detectLang, translate, type Lang, type MessageKey, type Params } from '../shared/i18n'
import type { CodeToUi, UiToCode } from '../shared/messages'
import { MAX_CHORDS, parseProgression } from '../shared/parse'
import { randomProgression, type RandomProgression } from '../shared/random'
import { DEFAULT_BPM, MAX_BPM, MIN_BPM, clampBpm, stepMs } from '../shared/tempo'
import { NEUTRAL_TONE, toPercent, type Tone } from '../shared/tone'
import { DEFAULT_SPACE } from '../shared/space'
import type { Chord, ChordToken } from '../shared/types'
import { ChordSynth } from './audio'
import { renderGuide } from './guide'
import { DEFAULT_VOICE, VOICES, type Voice } from './voices'

const post = (message: UiToCode) => parent.postMessage({ pluginMessage: message }, '*')
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const els = {
  sound: $<HTMLButtonElement>('sound'),
  displayChord: $<HTMLDivElement>('display-chord'),
  displayChip: $<HTMLSpanElement>('display-chip'),
  guideToggle: $<HTMLButtonElement>('guide-toggle'),
  voiceOpen: $<HTMLButtonElement>('voice-open'),
  voiceName: $<HTMLSpanElement>('voice-name'),
  voiceDrawer: $<HTMLDivElement>('voice-drawer'),
  voiceList: $<HTMLDivElement>('voice-list'),
  guideBody: $<HTMLDivElement>('guide-body'),
  cutoff: $<HTMLDivElement>('cutoff'),
  resonance: $<HTMLDivElement>('resonance'),
  cutoffValue: $<HTMLSpanElement>('cutoff-value'),
  resonanceValue: $<HTMLSpanElement>('resonance-value'),
  space: $<HTMLDivElement>('space'),
  spaceValue: $<HTMLSpanElement>('space-value'),
  notice: $<HTMLDivElement>('display-notice'),
  noticeTitle: $<HTMLElement>('notice-title'),
  noticeText: $<HTMLSpanElement>('notice-text'),
  displayTempo: $<HTMLSpanElement>('display-tempo'),
  bpm: $<HTMLSpanElement>('bpm'),
  bpmDown: $<HTMLButtonElement>('bpm-down'),
  bpmUp: $<HTMLButtonElement>('bpm-up'),
  displayKey: $<HTMLSpanElement>('display-key'),
  displayStep: $<HTMLSpanElement>('display-step'),
  input: $<HTMLInputElement>('progression'),
  random: $<HTMLButtonElement>('random'),
  help: $<HTMLParagraphElement>('help'),
  pads: $<HTMLDivElement>('pads'),
  seq: $<HTMLButtonElement>('seq'),
  seqText: $<HTMLSpanElement>('seq-text'),
  create: $<HTMLButtonElement>('create'),
  status: $<HTMLParagraphElement>('status'),
}

const pad2 = (n: number) => String(n).padStart(2, '0')

const synth = new ChordSynth()
let tokens: ChordToken[] = []
let rolled: RandomProgression | null = null // set by the dice, cleared by typing
let soundMuted = true
let bpm = DEFAULT_BPM
let tone: Tone = NEUTRAL_TONE
let space = DEFAULT_SPACE // sound only
let voice: Voice = DEFAULT_VOICE // sound only
let screenChord: Chord | null = null // the chord on the monitor, for repainting its chip

// ---- Language ----
// Everything visible is worded at render time, so switching language can re-word
// the whole panel, including the status line that is already showing.

let lang: Lang = detectLang(navigator.language)
const t = (key: MessageKey, params?: Params) => translate(lang, key, params)

/** The status line is kept as a function, so it can be re-worded after a language switch. */
let statusText: () => string = () => t('statusIntro')
function setStatus(text: () => string): void {
  statusText = text
  els.status.textContent = text()
}

function applyStaticText(): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey)
  })
  document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder as MessageKey)
  })
  document.querySelectorAll<HTMLElement>('[data-i18n-label]').forEach((el) => {
    const label = t(el.dataset.i18nLabel as MessageKey)
    el.setAttribute('aria-label', label)
    el.title = label
  })
}

function setLang(next: Lang, save: boolean): void {
  lang = next
  document.documentElement.lang = next
  document.querySelectorAll<HTMLButtonElement>('.lang [data-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === next))
  })
  applyStaticText()
  showGuideState()
  showVoice()
  render()
  showSeqState()
  showSoundState()
  els.status.textContent = statusText()
  if (save) post({ type: 'set-lang', lang: next })
}

document.querySelectorAll<HTMLButtonElement>('.lang [data-lang]').forEach((b) => {
  b.addEventListener('click', () => setLang(b.dataset.lang as Lang, true))
})

// ---- Progression -> pads (live preview; the canvas is untouched until "Create") ----

function validChords(): Chord[] {
  return tokens.filter((t): t is Extract<ChordToken, { ok: true }> => t.ok).map((t) => t.chord)
}

function render(): void {
  tokens = parseProgression(els.input.value)
  els.pads.replaceChildren()

  tokens.forEach((token, index) => {
    const pad = document.createElement('button')
    pad.type = 'button'
    pad.dataset.index = String(index)
    const step = `<span class="step">${pad2(index + 1)}</span>`
    if (token.ok) {
      pad.className = 'pad'
      paintPad(pad, token.chord)
      pad.innerHTML = `${step}<span class="led"></span><span class="chord"></span>`
      pad.querySelector('.chord')!.textContent = token.chord.label
      pad.title = token.chord.label
      pad.addEventListener('click', () => play(index, 'pad'))
    } else {
      pad.className = 'pad invalid'
      pad.innerHTML = `${step}<span class="chord"></span>`
      pad.querySelector('.chord')!.textContent = token.token
      pad.title = describeError(lang, token.error)
      pad.disabled = true
    }
    els.pads.appendChild(pad)
  })

  // Fill the row with empty steps so it always reads as a sequencer grid.
  const slots = Math.max(4, Math.ceil(tokens.length / 4) * 4)
  for (let i = tokens.length; i < slots; i++) {
    const empty = document.createElement('div')
    empty.className = 'pad empty'
    empty.innerHTML = `<span class="step">${pad2(i + 1)}</span>`
    els.pads.appendChild(empty)
  }

  const firstError = tokens.find((t): t is Extract<ChordToken, { ok: false }> => !t.ok)
  if (firstError) {
    els.help.textContent = `"${firstError.token}": ${describeError(lang, firstError.error)}`
    els.help.classList.add('error')
  } else {
    els.help.textContent = tokens.length >= MAX_CHORDS ? t('maxSteps', { n: MAX_CHORDS }) : t('help')
    els.help.classList.remove('error')
  }
  els.create.disabled = tokens.length === 0 || Boolean(firstError)
  if (validChords().length === 0) stopSequence()
  showDisplay(null)
}

// ---- Display ----

function paintPad(pad: HTMLElement, chord: Chord): void {
  pad.style.background = rgbToHex(chordToRgb(chord, tone))
  pad.style.color = rgbToHex(labelColorFor(chord, tone))
}

function keyText(): string {
  if (!rolled) return t('custom')
  return `${rolled.tonic} ${t(rolled.mode)} · ${rolled.pattern}`
}

/** Writes to the green monitor; a changed chord fades in. */
function setScreen(text: string, chord: Chord | null, compact: boolean): void {
  const el = els.displayChord
  if (el.textContent !== text) {
    el.textContent = text
    el.classList.remove('fade')
    void el.offsetWidth // restart the animation
    el.classList.add('fade')
  }
  el.style.fontSize = compact ? '16px' : ''
  screenChord = chord
  els.displayChip.style.background = chord ? rgbToHex(chordToRgb(chord, tone)) : 'transparent'
}

function showDisplay(index: number | null): void {
  if (paramTimer === null) els.displayKey.textContent = keyText()
  const token = index === null ? undefined : tokens[index]
  if (token && token.ok) {
    setScreen(token.chord.label, token.chord, false)
    els.displayStep.textContent = `STEP ${pad2(index! + 1)}/${pad2(tokens.length)}`
  } else {
    const chords = validChords()
    setScreen(chords.length ? chords.map((c) => c.label).join(' ') : '—', null, chords.length > 2)
    els.displayStep.textContent = `STEP --/${pad2(tokens.length)}`
  }
}

function lightPad(index: number, className: 'hit' | 'current'): void {
  const pad = els.pads.querySelector<HTMLElement>(`.pad[data-index="${index}"]`)
  if (!pad) return
  if (className === 'current') {
    els.pads.querySelectorAll('.pad.current').forEach((p) => p.classList.remove('current'))
    pad.classList.add('current')
  } else {
    pad.classList.add('hit')
    setTimeout(() => pad.classList.remove('hit'), 140)
  }
}

// ---- Sound ----

type Trigger = 'pad' | 'sequence'
const TRIGGER_KEY: Record<Trigger, MessageKey> = { pad: 'triggerPad', sequence: 'triggerSequence' }

function nudgeSound(): void {
  els.sound.classList.remove('nudge')
  void els.sound.offsetWidth // restart the animation
  els.sound.classList.add('nudge')
}

// ---- Sound-off warning on the monitor ----

let noticeTimer: number | null = null

function hideNotice(): void {
  if (noticeTimer !== null) clearTimeout(noticeTimer)
  noticeTimer = null
  els.notice.classList.remove('show')
  // Empty it too: it sits in the live region, and hidden text should not be read out.
  els.noticeTitle.textContent = ''
  els.noticeText.textContent = ''
}

/** Flickers a warning onto the monitor; pressing again restarts it. */
function showSoundOffNotice(): void {
  hideNotice() // reset first (it also empties the text), then fill it again
  els.noticeTitle.textContent = t('noticeSoundOff')
  els.noticeText.textContent = t('noticeTurnOn')
  void els.notice.offsetWidth // restart the animation
  els.notice.classList.add('show')
  noticeTimer = window.setTimeout(hideNotice, 2400)
}

/** Everything that tells the user sound is off: the speaker rings, the monitor warns. */
function warnSoundOff(): void {
  nudgeSound()
  showSoundOffNotice()
}

async function playChord(chord: Chord, trigger: Trigger): Promise<boolean> {
  // During step playback the chord rings about 1.5 steps, so fast tempos stay clear.
  const ringSec = trigger === 'sequence' ? (stepMs(bpm) * 1.5) / 1000 : undefined
  const played = await synth.play(chord, ringSec)
  if (played) {
    setStatus(() => t('statusPlayed', { chord: chord.label, trigger: t(TRIGGER_KEY[trigger]) }))
  } else {
    const state = synth.state
    if (state === 'off') {
      warnSoundOff() // the monitor says it; no need to repeat it in the status line
    } else {
      nudgeSound()
      setStatus(() => t('statusAudioState', { state }))
    }
  }
  return played
}

/** Plays the pad at `index` (a step of the current progression). */
async function play(index: number, trigger: Trigger): Promise<void> {
  const token = tokens[index]
  if (!token || !token.ok) return
  lightPad(index, trigger === 'sequence' ? 'current' : 'hit')
  // Sound off: put the warning up before the screen changes, in the same task, so
  // the new chord never shows for a frame before the cover appears.
  if (synth.state === 'off') {
    warnSoundOff()
    showDisplay(index)
    return
  }
  showDisplay(index)
  await playChord(token.chord, trigger)
}

function showSoundState(): void {
  const on = synth.state === 'running'
  els.sound.setAttribute('aria-pressed', String(on))
  const label = on ? t('soundOn') : t('soundTurnOn')
  els.sound.setAttribute('aria-label', label)
  els.sound.title = label
}

els.sound.addEventListener('click', async () => {
  try {
    if (soundMuted) {
      await synth.enable(showSoundState)
      soundMuted = false
      hideNotice()
      showSoundState()
      if (validChords().length > 0) await play(tokens.findIndex((t) => t.ok), 'pad')
    } else {
      await synth.mute()
      soundMuted = true
      stopSequence()
      showSoundState()
      setStatus(() => t('statusSoundOff'))
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    setStatus(() => t('statusAudioError', { message }))
  }
})

// ---- Step sequencer (loops; reads the live progression and tempo every step) ----

// A chain of setTimeout rather than setInterval: each step schedules the next one
// with the tempo of that moment, so changing the BPM takes effect on the next step.
let seqTimer: number | null = null
let seqPos = -1

function nextPlayable(from: number): number {
  for (let k = 1; k <= tokens.length; k++) {
    const i = (from + k) % tokens.length
    if (tokens[i]?.ok) return i
  }
  return -1
}

function tick(): void {
  seqPos = nextPlayable(seqPos)
  if (seqPos < 0) return stopSequence()
  play(seqPos, 'sequence')
  seqTimer = window.setTimeout(tick, stepMs(bpm))
}

function showSeqState(): void {
  const running = seqTimer !== null
  els.seq.setAttribute('aria-pressed', String(running))
  els.seqText.textContent = running ? t('stop') : t('playSteps')
}

function startSequence(): void {
  if (seqTimer !== null || validChords().length === 0) return
  if (soundMuted) {
    warnSoundOff()
    return
  }
  seqPos = -1
  tick()
  showSeqState()
}

function stopSequence(): void {
  if (seqTimer !== null) clearTimeout(seqTimer)
  seqTimer = null
  showSeqState()
  els.pads.querySelectorAll('.pad.current').forEach((p) => p.classList.remove('current'))
}

els.seq.addEventListener('click', () => (seqTimer === null ? startSequence() : stopSequence()))

// ---- Tempo ----

function setBpm(next: number): void {
  bpm = clampBpm(next)
  els.bpm.textContent = String(bpm)
  els.displayTempo.textContent = `♩ = ${bpm}`
  els.bpmDown.disabled = bpm <= MIN_BPM
  els.bpmUp.disabled = bpm >= MAX_BPM
  synth.setTempo(bpm) // keeps the echo on the beat
}

/** Press to nudge by 1 (Shift: 10); hold to keep going, faster after a moment. */
function holdToRepeat(button: HTMLButtonElement, direction: 1 | -1): void {
  let timer: number | null = null
  const stop = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }
  button.addEventListener('pointerdown', (e) => {
    const amount = (e.shiftKey ? 10 : 1) * direction
    setBpm(bpm + amount)
    let delay = 380
    const repeat = () => {
      setBpm(bpm + amount)
      delay = Math.max(50, delay * 0.8)
      timer = window.setTimeout(repeat, delay)
    }
    timer = window.setTimeout(repeat, delay)
  })
  button.addEventListener('pointerup', stop)
  button.addEventListener('pointerleave', stop)
  button.addEventListener('pointercancel', stop)
  // Keyboard: Enter / Space give a single nudge.
  button.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setBpm(bpm + (e.shiftKey ? 10 : 1) * direction)
    }
  })
}
holdToRepeat(els.bpmDown, -1)
holdToRepeat(els.bpmUp, 1)

// ---- Knobs: Tone (cutoff / resonance) and SPACE ----

// While a knob turns, the monitor's key line shows its value, like the parameter
// readout on a hardware synth; it returns to the key shortly after.
let paramTimer: number | null = null

function showParam(text: string): void {
  els.displayKey.textContent = text
  if (paramTimer !== null) clearTimeout(paramTimer)
  paramTimer = window.setTimeout(() => {
    paramTimer = null
    els.displayKey.textContent = keyText()
  }, 1200)
}

/** Recolors the pads and the monitor chip in place (no re-render, so playback is not disturbed). */
function repaint(): void {
  tokens.forEach((token, index) => {
    const pad = els.pads.querySelector<HTMLElement>(`.pad[data-index="${index}"]`)
    if (pad && token.ok) paintPad(pad, token.chord)
  })
  if (screenChord) els.displayChip.style.background = rgbToHex(chordToRgb(screenChord, tone))
}

function showKnob(knob: HTMLElement, label: HTMLElement, value: number): void {
  knob.style.setProperty('--v', String(value))
  knob.setAttribute('aria-valuenow', String(value))
  label.textContent = String(value)
}

function setTone(next: Tone, readout: boolean): void {
  tone = next
  showKnob(els.cutoff, els.cutoffValue, toPercent(tone.cutoff))
  showKnob(els.resonance, els.resonanceValue, toPercent(tone.resonance))
  synth.setTone(tone)
  repaint()
  if (readout) showParam(`CUT ${toPercent(tone.cutoff)} · RES ${toPercent(tone.resonance)}`)
}

/** SPACE changes the sound only: no repaint, and it is not sent with the swatches. */
function setSpace(next: number, readout: boolean): void {
  space = next
  showKnob(els.space, els.spaceValue, toPercent(space))
  synth.setSpace(space)
  if (readout) showParam(`SPACE ${toPercent(space)}`)
}

/**
 * A knob as in synth plugins: drag up or down (Shift for fine steps), arrow keys,
 * double-click for its default. It reads and writes its value (0..1) through
 * `get` / `set`, so the same control serves Tone and SPACE.
 */
function makeKnob(knob: HTMLElement, get: () => number, set: (value: number) => void, initial: number): void {
  const turnTo = (percent: number) => set(Math.min(100, Math.max(0, Math.round(percent))) / 100)
  let startY = 0
  let startValue = 0
  knob.addEventListener('pointerdown', (e) => {
    knob.setPointerCapture(e.pointerId)
    knob.classList.add('dragging')
    startY = e.clientY
    startValue = toPercent(get())
    // No focus() here: a scripted focus counts as keyboard focus and would show the ring.
  })
  knob.addEventListener('pointermove', (e) => {
    if (!knob.hasPointerCapture(e.pointerId)) return
    const perPixel = e.shiftKey ? 0.2 : 0.8 // ~125px for the full range
    turnTo(startValue + (startY - e.clientY) * perPixel)
  })
  const end = (e: PointerEvent) => {
    if (knob.hasPointerCapture(e.pointerId)) knob.releasePointerCapture(e.pointerId)
    knob.classList.remove('dragging')
  }
  knob.addEventListener('pointerup', end)
  knob.addEventListener('pointercancel', end)
  knob.addEventListener('dblclick', () => turnTo(initial * 100))
  knob.addEventListener('keydown', (e) => {
    const now = toPercent(get())
    const step = e.shiftKey ? 10 : 1
    const next =
      e.key === 'ArrowUp' || e.key === 'ArrowRight' ? now + step :
      e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? now - step :
      e.key === 'PageUp' ? now + 10 : e.key === 'PageDown' ? now - 10 :
      e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null
    if (next === null) return
    e.preventDefault()
    turnTo(next)
  })
}
makeKnob(els.cutoff, () => tone.cutoff, (v) => setTone({ ...tone, cutoff: v }, true), NEUTRAL_TONE.cutoff)
makeKnob(els.resonance, () => tone.resonance, (v) => setTone({ ...tone, resonance: v }, true), NEUTRAL_TONE.resonance)
makeKnob(els.space, () => space, (v) => setSpace(v, true), DEFAULT_SPACE)

// ---- Dice ----

els.random.addEventListener('click', () => {
  rolled = randomProgression()
  els.input.value = rolled.text
  render()
  els.random.classList.remove('roll')
  void els.random.offsetWidth
  els.random.classList.add('roll')
  const result = rolled
  setStatus(() => t('statusRolled', { pattern: result.pattern, key: `${result.tonic} ${t(result.mode)}` }))
  if (!soundMuted && seqTimer === null) play(0, 'pad')
})

// ---- Guide (how the music turns into color) ----

let guideOpen = false

function showGuideState(): void {
  els.guideToggle.setAttribute('aria-expanded', String(guideOpen))
  els.guideToggle.textContent = guideOpen ? '×' : '?'
  const label = guideOpen ? t('helpClose') : t('helpOpen')
  els.guideToggle.setAttribute('aria-label', label)
  els.guideToggle.title = label
  if (guideOpen) renderGuide(els.guideBody, t) // re-drawn in the current language
}

function setGuide(open: boolean): void {
  guideOpen = open
  document.getElementById('root')!.classList.toggle('guide-open', open)
  showGuideState()
  window.scrollTo(0, 0)
}

els.guideToggle.addEventListener('click', () => setGuide(!guideOpen))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && guideOpen) setGuide(false)
})

// ---- Voice (drawer) ----

const VOICE_TEXT: Record<Voice, { name: MessageKey; desc: MessageKey; wave: string }> = {
  soft: { name: 'voiceSoft', desc: 'voiceSoftDesc', wave: 'M2 13 L7 5 L12 13 L17 5 L22 13 L26 9' }, // triangle
  pad: { name: 'voicePad', desc: 'voicePadDesc', wave: 'M2 13 L9 5 L9 13 L16 5 L16 13 L23 5 L23 13' }, // saw
  bell: { name: 'voiceBell', desc: 'voiceBellDesc', wave: 'M2 9 Q4 1 6 9 Q8 16 10 9 Q12 4 14 9 Q16 12 18 9 Q20 7 22 9 L26 9' }, // a ring that fades
}

function showVoice(): void {
  els.voiceName.textContent = t(VOICE_TEXT[voice].name)
  els.voiceList.replaceChildren(
    ...VOICES.map((v) => {
      const option = document.createElement('button')
      option.type = 'button'
      option.className = 'voice-option'
      option.setAttribute('role', 'radio')
      option.setAttribute('aria-checked', String(v === voice))
      option.dataset.voice = v
      option.innerHTML = `<svg class="voice-wave" viewBox="0 0 28 18" aria-hidden="true"><path d="${VOICE_TEXT[v].wave}"/></svg><span class="voice-words"><strong></strong><span></span></span>`
      option.querySelector('strong')!.textContent = t(VOICE_TEXT[v].name)
      option.querySelector('.voice-words span')!.textContent = t(VOICE_TEXT[v].desc)
      option.addEventListener('click', () => setVoice(v, true))
      return option
    }),
  )
}

/** Picking a voice plays a short preview (when sound is on), so the choice is heard at once. */
function setVoice(next: Voice, preview: boolean): void {
  voice = next
  synth.setVoice(voice)
  showVoice()
  els.voiceList.querySelector<HTMLElement>(`[data-voice="${voice}"]`)?.focus()
  const sample = screenChord ?? validChords()[0]
  if (preview && !soundMuted && sample) void synth.play(sample)
}

function setDrawer(open: boolean): void {
  els.voiceDrawer.classList.toggle('open', open)
  els.voiceOpen.setAttribute('aria-expanded', String(open))
  if (open) els.voiceList.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
  else els.voiceOpen.focus()
}

els.voiceOpen.addEventListener('click', () => setDrawer(true))
els.voiceDrawer.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => setDrawer(false)))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && els.voiceDrawer.classList.contains('open')) setDrawer(false)
})

// ---- Create ----

els.create.addEventListener('click', () => {
  const chords = validChords()
  if (chords.length === 0) return
  post({ type: 'create-swatches', chords, source: chords.map((c) => c.label).join(' '), tone })
})

els.input.addEventListener('input', () => {
  rolled = null
  render()
})
els.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.create.disabled) els.create.click()
})

// ---- Messages from the sandbox ----

window.onmessage = (event: MessageEvent) => {
  const message = event.data?.pluginMessage as CodeToUi | undefined
  if (!message) return
  if (message.type === 'status') {
    const { key, params } = message
    setStatus(() => t(key, params))
  } else if (message.type === 'init') {
    if (message.lang && message.lang !== lang) setLang(message.lang, false)
  }
}

// ---- Panel height follows content ----

const root = $<HTMLDivElement>('root')
let lastHeight = 0
new ResizeObserver(() => {
  const height = Math.ceil(root.getBoundingClientRect().height)
  if (height !== lastHeight) {
    lastHeight = height
    post({ type: 'resize', height })
  }
}).observe(root)

setBpm(DEFAULT_BPM)
setTone(NEUTRAL_TONE, false)
setSpace(DEFAULT_SPACE, false)
setLang(lang, false)
