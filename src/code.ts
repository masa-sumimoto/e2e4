// Sandbox side: the only half that can touch the document (figma.*).
// Web Audio lives in the UI iframe; the two talk through postMessage.

import { chordToRgb, labelColorFor } from './shared/color'
import { SWATCH_KEY, SWATCH_VERSION, type CodeToUi, type StoredChord, type UiToCode } from './shared/messages'
import { MAX_CHORDS } from './shared/parse'
import type { Chord } from './shared/types'

const PANEL_WIDTH = 320
const SWATCH_SIZE = 120
/** Play mode: how long a swatch stays selected, so a hit reads as a key press. */
const RELEASE_MS = 150
const LABEL_FONT: FontName = { family: 'Inter', style: 'Medium' }

const post = (message: CodeToUi) => figma.ui.postMessage(message)

// ---- Swatches ----

async function loadLabelFont(): Promise<boolean> {
  try {
    await figma.loadFontAsync(LABEL_FONT)
    return true
  } catch (_e) {
    return false // swatches still work without labels
  }
}

function createSwatch(chord: Chord, withLabel: boolean): FrameNode {
  // A frame (not a rectangle) so the chord name can sit inside it.
  const swatch = figma.createFrame()
  swatch.name = chord.label
  swatch.layoutMode = 'VERTICAL'
  swatch.primaryAxisAlignItems = 'MAX' // label at the bottom
  swatch.paddingLeft = swatch.paddingRight = swatch.paddingTop = swatch.paddingBottom = 12
  swatch.resize(SWATCH_SIZE, SWATCH_SIZE)
  swatch.primaryAxisSizingMode = 'FIXED'
  swatch.counterAxisSizingMode = 'FIXED'
  swatch.cornerRadius = 14
  swatch.fills = [{ type: 'SOLID', color: chordToRgb(chord) }]

  const stored: StoredChord = { v: SWATCH_VERSION, chord }
  swatch.setPluginData(SWATCH_KEY, JSON.stringify(stored))

  if (withLabel) {
    const text = figma.createText()
    text.fontName = LABEL_FONT
    text.fontSize = 14
    text.characters = chord.label
    text.fills = [{ type: 'SOLID', color: labelColorFor(chord) }]
    swatch.appendChild(text)
  }
  return swatch
}

async function createSwatches(chords: Chord[], source: string): Promise<void> {
  const list = chords.slice(0, MAX_CHORDS)
  if (list.length === 0) {
    post({ type: 'status', text: 'Type a chord progression first.' })
    return
  }
  const withLabel = await loadLabelFont()

  const frame = figma.createFrame()
  frame.name = '#e2e4 · ' + source
  frame.layoutMode = 'HORIZONTAL'
  frame.primaryAxisSizingMode = 'AUTO'
  frame.counterAxisSizingMode = 'AUTO'
  frame.itemSpacing = 16
  frame.paddingTop = frame.paddingBottom = frame.paddingLeft = frame.paddingRight = 24
  frame.cornerRadius = 20
  frame.fills = [{ type: 'SOLID', color: { r: 0.055, g: 0.055, b: 0.063 } }]

  for (const chord of list) frame.appendChild(createSwatch(chord, withLabel))

  figma.currentPage.appendChild(frame)
  const center = figma.viewport.center
  frame.x = Math.round(center.x - frame.width / 2)
  frame.y = Math.round(center.y - frame.height / 2)
  frame.setRelaunchData({ play: 'Play these chord swatches' })
  figma.viewport.scrollAndZoomIntoView([frame])

  const note = withLabel ? '' : ' (Inter was unavailable, so labels were skipped.)'
  post({ type: 'status', text: `Created ${list.length} swatches. Select one to hear it.${note}` })
}

// ---- Selection -> sound ----

/** Finds the chord on the node or its ancestors (clicking a label still plays its swatch). */
function findChord(node: BaseNode | null): { chord: Chord; swatch: SceneNode } | null {
  for (let current = node; current && current.type !== 'PAGE' && current.type !== 'DOCUMENT'; current = current.parent) {
    const raw = current.getPluginData(SWATCH_KEY)
    if (!raw) continue
    try {
      const stored = JSON.parse(raw) as StoredChord
      if (stored.v === SWATCH_VERSION) return { chord: stored.chord, swatch: current as SceneNode }
    } catch (_e) {
      return null
    }
  }
  return null
}

// selectionchange only fires when the selection changes, so re-clicking the
// selected swatch is silent. Play mode releases the selection after each hit.
let playMode = false
let releaseTimer: number | null = null

function releaseSelection(): void {
  if (releaseTimer !== null) clearTimeout(releaseTimer)
  releaseTimer = setTimeout(() => {
    releaseTimer = null
    figma.currentPage.selection = [] // fires selectionchange with nothing selected: ignored below
  }, RELEASE_MS)
}

function onSelectionChange(): void {
  const selection = figma.currentPage.selection
  if (selection.length !== 1) return
  const found = findChord(selection[0])
  if (!found) return
  post({ type: 'play', chord: found.chord, trigger: 'selection' })
  if (playMode) releaseSelection()
}

// ---- Boot ----

figma.root.setRelaunchData({ open: 'See the sound, hear the design' })
figma.showUI(__html__, { width: PANEL_WIDTH, height: 420, themeColors: true })
figma.on('selectionchange', onSelectionChange)

figma.ui.onmessage = async (message: UiToCode) => {
  if (message.type === 'resize') {
    figma.ui.resize(PANEL_WIDTH, Math.max(120, Math.min(900, Math.round(message.height))))
  } else if (message.type === 'create-swatches') {
    await createSwatches(message.chords, message.source)
  } else if (message.type === 'set-play-mode') {
    playMode = message.on
    if (playMode && figma.currentPage.selection.length > 0) figma.currentPage.selection = []
  }
}
