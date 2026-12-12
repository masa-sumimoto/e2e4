// Sandbox side: the only half that can touch the document (figma.*).
// Web Audio lives in the UI iframe; the two talk through postMessage.
// Roles: the plugin is the instrument (all playing happens in the panel); the canvas
// receives the results (swatches), which stay ordinary, silent layers.

import { chordToRgb, labelColorFor } from './shared/color'
import { isLang } from './shared/i18n'
import { LANG_KEY, type CodeToUi, type UiToCode } from './shared/messages'
import { normalizeTone, type Tone } from './shared/tone'
import { SWATCH_NAMESPACE, SWATCH_SHARED_KEY, encodeSwatch } from './shared/swatchData'
import { MAX_CHORDS } from './shared/parse'
import type { Chord } from './shared/types'

const PANEL_WIDTH = 320
const SWATCH_SIZE = 120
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

function createSwatch(chord: Chord, tone: Tone, withLabel: boolean): FrameNode {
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
  swatch.fills = [{ type: 'SOLID', color: chordToRgb(chord, tone) }]

  // Invisible data on the node: this, not the layer name or color, is what makes it play.
  swatch.setSharedPluginData(SWATCH_NAMESPACE, SWATCH_SHARED_KEY, encodeSwatch(chord))

  if (withLabel) {
    const text = figma.createText()
    text.fontName = LABEL_FONT
    text.fontSize = 14
    text.characters = chord.label
    text.fills = [{ type: 'SOLID', color: labelColorFor(chord, tone) }]
    swatch.appendChild(text)
  }
  return swatch
}

async function createSwatches(chords: Chord[], source: string, tone: Tone): Promise<void> {
  const list = chords.slice(0, MAX_CHORDS)
  if (list.length === 0) {
    post({ type: 'status', key: 'statusNeedProgression' })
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

  for (const chord of list) frame.appendChild(createSwatch(chord, tone, withLabel))

  figma.currentPage.appendChild(frame)
  const center = figma.viewport.center
  frame.x = Math.round(center.x - frame.width / 2)
  frame.y = Math.round(center.y - frame.height / 2)
  figma.viewport.scrollAndZoomIntoView([frame])

  post({ type: 'status', key: withLabel ? 'statusCreated' : 'statusCreatedNoLabels', params: { n: list.length } })
}

// ---- Boot ----

figma.root.setRelaunchData({ open: 'See the sound, hear the design' })
figma.showUI(__html__, { width: PANEL_WIDTH, height: 420, themeColors: true })

// Tell the UI which language was saved last time (null: let it detect).
figma.clientStorage
  .getAsync(LANG_KEY)
  .then((saved) => post({ type: 'init', lang: isLang(saved) ? saved : null }))
  .catch(() => post({ type: 'init', lang: null }))

figma.ui.onmessage = async (message: UiToCode) => {
  if (message.type === 'resize') {
    figma.ui.resize(PANEL_WIDTH, Math.max(120, Math.min(900, Math.round(message.height))))
  } else if (message.type === 'create-swatches') {
    await createSwatches(message.chords, message.source, normalizeTone(message.tone))
  } else if (message.type === 'set-lang') {
    await figma.clientStorage.setAsync(LANG_KEY, message.lang)
  }
}
