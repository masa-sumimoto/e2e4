import type { ChordError } from './types'

export type Lang = 'en' | 'ja'
export const LANGS: Lang[] = ['en', 'ja']

// Chord names, roman numerals and hardware-style micro labels (STEP 01/04, 01, 02)
// are deliberately not translated: like the print on a device, they stay in English.
const en = {
  progression: 'Progression',
  output: 'Output',
  helpOpen: 'How E2E4 works',
  helpClose: 'Back to the panel',
  helpTitle: 'How it works',
  helpLead: 'A plugin that puts out sound and color, in sync.',
  helpStep1: 'Type a chord progression (or press the dice button).',
  helpStep2: 'Play it with “Play steps” (turn sound on with the top-right button).',
  helpStep3: 'Adjust the tempo and tone.',
  helpOutro: 'When the sound (and the colors) feel right, press “Create swatches” to put them on the canvas.',
  helpHueTitle: 'Root note → hue',
  helpHueBody: 'The root picks the hue. Roots sit in circle-of-fifths order, 30° apart, so closely related keys get neighbouring colors (C and G) and distant ones sit opposite (C and F#).',
  helpFamilyTitle: 'Chord type → lightness & vividness',
  helpFamilyBody: 'The chord type sets the mood of the color. Every example below has the same root (F), so only the type changes.',
  famMajor: 'Major',
  famMajorMood: 'open, bright · maj7, 6, add9',
  famMinor: 'Minor',
  famMinorMood: 'sunk a little · m7, m6, m9',
  famDominant: 'Dominant',
  famDominantMood: 'tense, vivid · 7, 9',
  famDiminished: 'Diminished',
  famDiminishedMood: 'unstable, dim · dim7, m7b5',
  famAugmented: 'Augmented',
  famAugmentedMood: 'floating, pale',
  famSuspended: 'Suspended',
  famSuspendedMood: 'unresolved · sus2, 7sus4',
  helpToneTitle: 'Tone knobs → the whole palette',
  helpToneBody: 'CUT (cutoff) sets brightness: turn it down to muffle the sound and darken the colors. RES (resonance) sets vividness: turn it up to sharpen the sound and saturate the colors. The hue, your key, never moves. 50/50 leaves the palette untouched.',
  helpSoundOnly: 'You can also change the voice (the ♪ button) and SPACE (reverb and a tempo-synced echo). These change the sound only; the colors stay the same.',
  helpAxisCut: 'CUT →',
  helpAxisRes: 'RES →',
  helpTempoTitle: 'Tempo → time',
  helpTempoBody: 'BPM sets the speed of step playback. One step lasts a half note (two beats).',
  helpStepMs: '1 step = {ms} ms',
  helpNameTitle: 'The name',
  helpNameBody: "E2E4 is the opening move in chess, the range of a guitar's open strings (E2–E4), and, with a #, a CSS color.",
  tempoTone: 'Tempo & Tone',
  voice: 'Voice',
  voiceOpen: 'Change the voice (sound only)',
  voiceSoft: 'Soft',
  voiceSoftDesc: 'Gentle and round. The default.',
  voicePad: 'Pad',
  voicePadDesc: 'Slow, wide saws. The filter shows best here.',
  voiceBell: 'Bell',
  voiceBellDesc: 'Bright and glassy, with a long ring.',
  voiceNote: 'The voice changes the sound only; the colors stay the same.',
  close: 'Close',
  cutoff: 'Cutoff: brightness of the sound and the colors. Drag up or down (Shift for fine steps); double-click to reset.',
  resonance: 'Resonance: sharpness of the sound, vividness of the colors. Drag up or down (Shift for fine steps); double-click to reset.',
  space: 'Space: reverb and echo. Sound only; the colors stay the same. Drag up or down (Shift for fine steps); double-click to reset.',
  placeholder: 'e.g. Am F C G',
  random: 'Random progression',
  help: 'Type chords, or roll the dice.',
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
}

export type MessageKey = keyof typeof en

// Record<MessageKey, string> makes a missing Japanese entry a type error.
const ja: Record<MessageKey, string> = {
  progression: 'コード進行',
  output: '出力',
  helpOpen: 'E2E4 の仕組み',
  helpClose: 'パネルに戻る',
  helpTitle: '仕組み',
  helpLead: '音と色の両方がシンクロし出力されるプラグインです。',
  helpStep1: '音楽のコードを入力（もしくはサイコロボタンを押す）',
  helpStep2: '「ステップ再生」で再生する（画面右上ボタンでサウンドオン）',
  helpStep3: 'テンポやトーンを整える',
  helpOutro: '最後にお気に入りの音（配色）になったら「スウォッチを作成」でキャンバスに書き出します。',
  helpHueTitle: '根音 → 色相',
  helpHueBody: '根音（コードの土台の音）が色相を決めます。五度圏の順に30°ずつ並べているので、近い関係のキーは隣り合う色（C と G）、遠い関係のキーは反対側の色（C と F#）になります。',
  helpFamilyTitle: 'コードの種類 → 明るさと鮮やかさ',
  helpFamilyBody: 'コードの種類が、色の「気分」を決めます。下の例はすべて同じ根音（F）なので、違いは種類によるものだけです。',
  famMajor: 'メジャー',
  famMajorMood: '開けて明るい · maj7, 6, add9',
  famMinor: 'マイナー',
  famMinorMood: '少し沈む · m7, m6, m9',
  famDominant: 'ドミナント',
  famDominantMood: '緊張して鮮やか · 7, 9',
  famDiminished: 'ディミニッシュ',
  famDiminishedMood: '不安定で暗い · dim7, m7b5',
  famAugmented: 'オーギュメント',
  famAugmentedMood: '浮遊して淡い',
  famSuspended: 'サス',
  famSuspendedMood: '解決しない · sus2, 7sus4',
  helpToneTitle: 'トーンのつまみ → パレット全体',
  helpToneBody: 'CUT（カットオフ）は明るさ。下げると音がこもり、色が暗くなります。RES（レゾナンス）は鮮やかさ。上げると音にクセが出て、色が鮮やかになります。色相（キー）は変わりません。50/50 が元のパレットです。',
  helpSoundOnly: '音色（♪ ボタン）と SPACE（リバーブとテンポに合わせたエコー）も変えられますが、これらは音だけを変えるもので、色には影響しません。',
  helpAxisCut: 'CUT →',
  helpAxisRes: 'RES →',
  helpTempoTitle: 'テンポ → 時間',
  helpTempoBody: 'BPM がステップ再生の速さを決めます。1ステップは2分音符（2拍）分です。',
  helpStepMs: '1ステップ = {ms} ms',
  helpNameTitle: '名前の由来',
  helpNameBody: 'E2E4 は、チェスの最初の一手、ギターの開放弦の音域（E2〜E4）、そして # を付けると CSS の色になります。',
  tempoTone: 'テンポ & トーン',
  voice: '音色',
  voiceOpen: '音色を切り替える（音だけ）',
  voiceSoft: 'ソフト',
  voiceSoftDesc: 'やわらかく丸い音。標準の音色です。',
  voicePad: 'パッド',
  voicePadDesc: 'ゆっくり広がる音。フィルターがいちばんよく効きます。',
  voiceBell: 'ベル',
  voiceBellDesc: 'きらきらしたガラスのような音。余韻が長めです。',
  voiceNote: '音色で変わるのは音だけで、色は変わりません。',
  close: '閉じる',
  cutoff: 'カットオフ：音と色の明るさ。上下にドラッグ（Shift で細かく）、ダブルクリックで中央に戻ります。',
  resonance: 'レゾナンス：音のクセと色の鮮やかさ。上下にドラッグ（Shift で細かく）、ダブルクリックで中央に戻ります。',
  space: 'スペース：リバーブとエコー。音だけで、色は変わりません。上下にドラッグ（Shift で細かく）、ダブルクリックで初期値に戻ります。',
  placeholder: '例: Am F C G',
  random: 'ランダムな進行',
  help: 'コードを入力するか、サイコロを振ってください。',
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
