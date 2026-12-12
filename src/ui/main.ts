import { chordToRgb, labelColorFor, rgbToHex } from '../shared/color'
import type { CodeToUi, UiToCode } from '../shared/messages'
import { MAX_CHORDS, parseProgression } from '../shared/parse'
import type { Chord, ChordToken } from '../shared/types'
import { ChordSynth } from './audio'

const post = (message: UiToCode) => parent.postMessage({ pluginMessage: message }, '*')
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const input = $<HTMLInputElement>('progression')
const chips = $<HTMLDivElement>('chips')
const help = $<HTMLParagraphElement>('help')
const enableBtn = $<HTMLButtonElement>('enable')
const modeBtn = $<HTMLButtonElement>('mode')
const modeHint = $<HTMLParagraphElement>('mode-hint')
const createBtn = $<HTMLButtonElement>('create')
const status = $<HTMLParagraphElement>('status')

const HELP_TEXT = 'Separate chords with spaces, commas or |. Tap a color to hear it.'
const synth = new ChordSynth()
let tokens: ChordToken[] = []
let playMode = false

const setStatus = (text: string) => { status.textContent = text }
const setToggle = (button: HTMLButtonElement, on: boolean, text: string) => {
  button.setAttribute('aria-pressed', String(on))
  button.querySelector('.toggle-text')!.textContent = text
}

// ---- Progression -> chips (live preview, no canvas work) ----

function validChords(): Chord[] {
  return tokens
    .filter((t): t is Extract<ChordToken, { ok: true }> => t.ok)
    .map((t) => t.chord)
}

function render(): void {
  tokens = parseProgression(input.value)
  chips.replaceChildren()

  tokens.forEach((token, index) => {
    const chip = document.createElement('button')
    chip.type = 'button'
    if (token.ok) {
      chip.className = 'chip'
      chip.style.background = rgbToHex(chordToRgb(token.chord))
      chip.style.color = rgbToHex(labelColorFor(token.chord))
      chip.textContent = token.chord.label
      chip.title = `Play ${token.chord.label}`
      chip.addEventListener('click', () => play(token.chord, 'panel', index))
    } else {
      chip.className = 'chip invalid'
      chip.textContent = token.token
      chip.title = token.reason
      chip.disabled = true
    }
    chips.appendChild(chip)
  })

  const firstError = tokens.find((t): t is Extract<ChordToken, { ok: false }> => !t.ok)
  if (firstError) {
    help.textContent = `"${firstError.token}": ${firstError.reason}`
    help.classList.add('error')
  } else {
    help.textContent = tokens.length >= MAX_CHORDS ? `Up to ${MAX_CHORDS} chords.` : HELP_TEXT
    help.classList.remove('error')
  }
  createBtn.disabled = tokens.length === 0 || Boolean(firstError)
}

function flashChip(index: number): void {
  const chip = chips.children[index] as HTMLElement | undefined
  if (!chip) return
  chip.classList.add('hit')
  setTimeout(() => chip.classList.remove('hit'), 120)
}

// ---- Sound ----

async function play(chord: Chord, trigger: 'panel' | 'selection', chipIndex?: number): Promise<void> {
  if (chipIndex !== undefined) flashChip(chipIndex)
  const played = await synth.play(chord)
  if (played) setStatus(`${chord.label} · ${trigger}`)
  else if (synth.state === 'off') setStatus(`${chord.label}: enable sound to hear it.`)
  else setStatus(`Audio is ${synth.state}, so ${chord.label} could not play.`)
}

function showAudioState(): void {
  const on = synth.state === 'running'
  setToggle(enableBtn, on, on ? 'Sound on' : 'Enable sound')
}

enableBtn.addEventListener('click', async () => {
  try {
    await synth.enable(showAudioState)
    showAudioState()
    const first = validChords()[0]
    if (first) await play(first, 'panel', 0)
  } catch (e) {
    setStatus('Could not start audio: ' + (e instanceof Error ? e.message : String(e)))
  }
})

// ---- Mode ----

modeBtn.addEventListener('click', () => {
  playMode = !playMode
  setToggle(modeBtn, playMode, playMode ? 'Play mode' : 'Edit mode')
  modeHint.textContent = playMode
    ? 'Play mode: tap any swatch, even the same one again, to play it.'
    : 'Edit mode: swatches stay selected, so you can edit them.'
  post({ type: 'set-play-mode', on: playMode })
})

// ---- Create ----

createBtn.addEventListener('click', () => {
  const chords = validChords()
  if (chords.length === 0) return
  post({ type: 'create-swatches', chords, source: chords.map((c) => c.label).join(' ') })
})

input.addEventListener('input', render)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !createBtn.disabled) createBtn.click()
})

// ---- Messages from the sandbox ----

window.onmessage = (event: MessageEvent) => {
  const message = event.data?.pluginMessage as CodeToUi | undefined
  if (!message) return
  if (message.type === 'play') {
    // Light up the matching chip when the swatch is from the current progression.
    const index = tokens.findIndex((t) => t.ok && t.chord.label === message.chord.label)
    play(message.chord, message.trigger, index >= 0 ? index : undefined)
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

render()
