import type { ChordError } from './types'

export type Lang = 'en' | 'ja'
export const LANGS: Lang[] = ['en', 'ja']

// Chord names, roman numerals and hardware-style micro labels (STEP 01/04, 01, 02)
// are deliberately not translated: like the print on a device, they stay in English.
const en = {
  progression: 'Progression',
  output: 'Output',
  tempoTone: 'Tempo & Tone',
  cutoff: 'Cutoff: brightness of the sound and the colors. Drag up or down (Shift for fine steps); double-click to reset.',
  resonance: 'Resonance: sharpness of the sound, vividness of the colors. Drag up or down (Shift for fine steps); double-click to reset.',
  placeholder: 'e.g. Am F C G',
  random: 'Random progression',
  help: 'Type chords, or roll the dice. Tap a pad to hear it.',
  maxSteps: 'Up to {n} steps.',
  errorNoRoot: 'Start with a note name (A–G)',
  errorUnknownQuality: 'Unknown chord type "{suffix}"',
  custom: 'CUSTOM',
  major: 'major',
  minor: 'minor',
  playSteps: 'Play steps',
  tempo: 'Tempo (hold to change, Shift for ±10)',
  slower: 'Slower',
  faster: 'Faster',
  stop: 'Stop',
  create: 'Create swatches',
  soundTurnOn: 'Turn sound on',
  soundOn: 'Sound on',
  language: 'Language',
  statusIntro: 'Turn sound on to hear the colors.',
  noticeSoundOff: 'SOUND OFF',
  noticeTurnOn: 'Turn it on, top right ↗',
  statusAudioState: 'Audio is {state}.',
  statusSoundOff: 'Sound off.',
  statusAudioError: 'Could not start audio: {message}',
  statusPlayed: '{chord} · {trigger}',
  triggerPad: 'pad',
  triggerSequence: 'sequence',
  statusRolled: 'Rolled {pattern} in {key}.',
  statusNeedProgression: 'Type a chord progression first.',
  statusCreated: 'Created {n} swatches.',
  statusCreatedNoLabels: 'Created {n} swatches (Inter was unavailable, so labels were skipped).',
}

export type MessageKey = keyof typeof en

// Record<MessageKey, string> makes a missing Japanese entry a type error.
const ja: Record<MessageKey, string> = {
  progression: 'コード進行',
  output: '出力',
  tempoTone: 'テンポ & トーン',
  cutoff: 'カットオフ：音と色の明るさ。上下にドラッグ（Shift で細かく）、ダブルクリックで中央に戻ります。',
  resonance: 'レゾナンス：音のクセと色の鮮やかさ。上下にドラッグ（Shift で細かく）、ダブルクリックで中央に戻ります。',
  placeholder: '例: Am F C G',
  random: 'ランダムな進行',
  help: 'コードを入力するか、サイコロを振ってください。パッドを押すと鳴ります。',
  maxSteps: '最大 {n} ステップまでです。',
  errorNoRoot: '音名（A〜G）から始めてください',
  errorUnknownQuality: '「{suffix}」は対応していないコードの種類です',
  custom: 'カスタム',
  major: 'メジャー',
  minor: 'マイナー',
  playSteps: 'ステップ再生',
  tempo: 'テンポ（長押しで連続、Shift で ±10）',
  slower: '遅く',
  faster: '速く',
  stop: '停止',
  create: 'スウォッチを作成',
  soundTurnOn: 'サウンドをオンにする',
  soundOn: 'サウンドはオンです',
  language: '言語',
  statusIntro: 'サウンドをオンにすると、色が聴こえます。',
  noticeSoundOff: 'サウンド OFF',
  noticeTurnOn: '右上のスピーカーでオンに ↗',
  statusAudioState: 'オーディオの状態：{state}',
  statusSoundOff: 'サウンドをオフにしました。',
  statusAudioError: 'オーディオを開始できませんでした：{message}',
  statusPlayed: '{chord} · {trigger}',
  triggerPad: 'パッド',
  triggerSequence: 'シーケンス',
  statusRolled: '{key} の {pattern} を作りました。',
  statusNeedProgression: '先にコード進行を入力してください。',
  statusCreated: '{n} 個のスウォッチを作りました。',
  statusCreatedNoLabels: '{n} 個のスウォッチを作りました（Inter フォントがないため、ラベルは省きました）。',
}

const DICT: Record<Lang, Record<MessageKey, string>> = { en, ja }

export type Params = Record<string, string | number>

/** Looks up a message and fills in {placeholders}. */
export function translate(lang: Lang, key: MessageKey, params: Params = {}): string {
  return DICT[lang][key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  )
}

export function describeError(lang: Lang, error: ChordError): string {
  return error.code === 'no-root'
    ? translate(lang, 'errorNoRoot')
    : translate(lang, 'errorUnknownQuality', { suffix: error.suffix })
}

/** Picks Japanese for Japanese-language systems, English otherwise. */
export function detectLang(locale: string | undefined): Lang {
  return locale && locale.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'ja'
}

/** Placeholder names used by a message, e.g. ["n"]. Exposed for tests. */
export function placeholders(lang: Lang, key: MessageKey): string[] {
  return (DICT[lang][key].match(/\{(\w+)\}/g) ?? []).sort()
}

export const MESSAGE_KEYS = Object.keys(en) as MessageKey[]
