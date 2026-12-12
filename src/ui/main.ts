import { chordToRgb, labelColorFor, rgbToHex } from '../shared/color'
import type { CodeToUi, UiToCode } from '../shared/messages'
import { MAX_CHORDS, parseProgression } from '../shared/parse'
import { randomProgression } from '../shared/random'
import type { Chord, ChordToken } from '../shared/types'
import { ChordSynth } from './audio'

const post = (message: UiToCode) => parent.postMessage({ pluginMessage: message }, '*')
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const els = {
  sound: $<HTMLButtonElement>('sound'),
  displayChord: $<HTMLDivElement>('display-chord'),
  displayChip: $<HTMLSpanElement>('display-chip'),
  displayKey: $<HTMLSpanElement>('display-key'),
  displayStep: $<HTMLSpanElement>('display-step'),
  input: $<HTMLInputElement>('progression'),
  random: $<HTMLButtonElement>('random'),
  help: $<HTMLParagraphElement>('help'),
  stepCount: $<HTMLElement>('step-count'),
  pads: $<HTMLDivElement>('pads'),
  seq: $<HTMLButtonElement>('seq'),
  seqText: $<HTMLSpanElement>('seq-text'),
  modeEdit: $<HTMLButtonElement>('mode-edit'),
  modeTap: $<HTMLButtonElement>('mode-tap'),
  modeHint: $<HTMLParagraphElement>('mode-hint'),
  create: $<HTMLButtonElement>('create'),
  status: $<HTMLParagraphElement>('status'),
}

const HELP_TEXT = 'Type chords, or roll the dice. Tap a pad to hear it.'
const STEP_MS = 900 // one chord per step while sequencing
const pad2 = (n: number) => String(n).padStart(2, '0')

const synth = new ChordSynth()
let tokens: ChordToken[] = []
let keyLabel = 'CUSTOM' // set by the dice, cleared by typing

const setStatus = (text: string) => { els.status.textContent = text }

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
      pad.style.background = rgbToHex(chordToRgb(token.chord))
      pad.style.color = rgbToHex(labelColorFor(token.chord))
      pad.innerHTML = `${step}<span class="led"></span><span class="chord"></span>`
      pad.querySelector('.chord')!.textContent = token.chord.label
      pad.title = `Play ${token.chord.label}`
      pad.addEventListener('click', () => play(index, 'pad'))
    } else {
      pad.className = 'pad invalid'
      pad.innerHTML = `${step}<span class="chord"></span>`
      pad.querySelector('.chord')!.textContent = token.token
      pad.title = token.reason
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

  els.stepCount.textContent = pad2(tokens.length)
  const firstError = tokens.find((t): t is Extract<ChordToken, { ok: false }> => !t.ok)
  if (firstError) {
    els.help.textContent = `"${firstError.token}": ${firstError.reason}`
    els.help.classList.add('error')
  } else {
    els.help.textContent = tokens.length >= MAX_CHORDS ? `Up to ${MAX_CHORDS} steps.` : HELP_TEXT
    els.help.classList.remove('error')
  }
  els.create.disabled = tokens.length === 0 || Boolean(firstError)
  if (validChords().length === 0) stopSequence()
  showDisplay(null)
}

// ---- Display ----

/** Writes to the green monitor; a changed chord gets a short tube glitch. */
function setScreen(text: string, chord: Chord | null, compact: boolean): void {
  const el = els.displayChord
  if (el.textContent !== text) {
    el.textContent = text
    el.classList.remove('glitch')
    void el.offsetWidth // restart the animation
    el.classList.add('glitch')
  }
  el.style.fontSize = compact ? '16px' : ''
  els.displayChip.style.background = chord ? rgbToHex(chordToRgb(chord)) : 'transparent'
}

function showDisplay(index: number | null): void {
  els.displayKey.textContent = keyLabel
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

function nudgeSound(): void {
  els.sound.classList.remove('nudge')
  void els.sound.offsetWidth // restart the animation
  els.sound.classList.add('nudge')
}

async function playChord(chord: Chord): Promise<boolean> {
  const played = await synth.play(chord)
  if (!played) {
    nudgeSound()
    setStatus(synth.state === 'off' ? 'Turn sound on (top right) to hear it.' : `Audio is ${synth.state}.`)
  }
  return played
}

/** Plays the pad at `index` (a step of the current progression). */
async function play(index: number, trigger: 'pad' | 'canvas' | 'sequence'): Promise<void> {
  const token = tokens[index]
  if (!token || !token.ok) return
  lightPad(index, trigger === 'sequence' ? 'current' : 'hit')
  showDisplay(index)
  if (await playChord(token.chord)) setStatus(`${token.chord.label} · ${trigger}`)
}

function showSoundState(): void {
  const on = synth.state === 'running'
  els.sound.setAttribute('aria-pressed', String(on))
  const label = on ? 'Sound on' : 'Turn sound on'
  els.sound.setAttribute('aria-label', label)
  els.sound.title = label
}

let soundMuted = true
els.sound.addEventListener('click', async () => {
  try {
    if (soundMuted) {
      await synth.enable(showSoundState)
      soundMuted = false
      showSoundState()
      if (validChords().length > 0) await play(tokens.findIndex((t) => t.ok), 'pad')
    } else {
      await synth.mute()
      soundMuted = true
      stopSequence()
      showSoundState()
      setStatus('Sound off.')
    }
  } catch (e) {
    setStatus('Could not start audio: ' + (e instanceof Error ? e.message : String(e)))
  }
})

// ---- Step sequencer (loops; reads the live progression, so you can edit while it plays) ----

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
}

function startSequence(): void {
  if (seqTimer !== null || validChords().length === 0) return
  if (soundMuted) {
    nudgeSound()
    setStatus('Turn sound on (top right) to play the steps.')
    return
  }
  seqPos = -1
  tick()
  seqTimer = window.setInterval(tick, STEP_MS)
  els.seq.setAttribute('aria-pressed', 'true')
  els.seqText.textContent = 'Stop'
}

function stopSequence(): void {
  if (seqTimer !== null) clearInterval(seqTimer)
  seqTimer = null
  els.seq.setAttribute('aria-pressed', 'false')
  els.seqText.textContent = 'Play steps'
  els.pads.querySelectorAll('.pad.current').forEach((p) => p.classList.remove('current'))
}

els.seq.addEventListener('click', () => (seqTimer === null ? startSequence() : stopSequence()))

// ---- Dice ----

els.random.addEventListener('click', () => {
  const result = randomProgression()
  els.input.value = result.text
  keyLabel = `${result.key} · ${result.pattern}`
  render()
  els.random.classList.remove('roll')
  void els.random.offsetWidth
  els.random.classList.add('roll')
  setStatus(`Rolled ${result.pattern} in ${result.key}.`)
  if (!soundMuted && seqTimer === null) play(0, 'pad')
})

// ---- Canvas mode ----

function setTapMode(on: boolean): void {
  els.modeEdit.setAttribute('aria-pressed', String(!on))
  els.modeTap.setAttribute('aria-pressed', String(on))
  els.modeHint.textContent = on
    ? 'Tap: tap swatches on the canvas, even the same one again, to play them.'
    : 'Edit: swatches stay selected when clicked, so you can edit them.'
  post({ type: 'set-play-mode', on })
}
els.modeEdit.addEventListener('click', () => setTapMode(false))
els.modeTap.addEventListener('click', () => setTapMode(true))

// ---- Create ----

els.create.addEventListener('click', () => {
  const chords = validChords()
  if (chords.length === 0) return
  post({ type: 'create-swatches', chords, source: chords.map((c) => c.label).join(' ') })
})

els.input.addEventListener('input', () => {
  keyLabel = 'CUSTOM'
  render()
})
els.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !els.create.disabled) els.create.click()
})

// ---- Messages from the sandbox ----

window.onmessage = async (event: MessageEvent) => {
  const message = event.data?.pluginMessage as CodeToUi | undefined
  if (!message) return
  if (message.type === 'play') {
    const index = tokens.findIndex((t) => t.ok && t.chord.label === message.chord.label)
    if (index >= 0) {
      play(index, 'canvas')
    } else if (await playChord(message.chord)) {
      // A swatch from another progression: still play it and show it.
      setScreen(message.chord.label, message.chord, false)
      setStatus(`${message.chord.label} · canvas`)
    }
  } else if (message.type === 'status') {
    setStatus(message.text)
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

setTapMode(false)
render()
