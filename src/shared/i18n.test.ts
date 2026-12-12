import { describe, expect, it } from 'vitest'
import { MESSAGE_KEYS, describeError, detectLang, isLang, placeholders, translate } from './i18n'

describe('translate', () => {
  it('fills in placeholders', () => {
    expect(translate('en', 'statusCreated', { n: 4 })).toMatch(/^Created 4 swatches\./)
    expect(translate('ja', 'statusCreated', { n: 4 })).toMatch(/^4 個のスウォッチを作りました。/)
  })

  it('leaves unknown placeholders visible instead of dropping them', () => {
    expect(translate('en', 'maxSteps')).toBe('Up to {n} steps.')
  })
})

describe('dictionary', () => {
  it('uses the same placeholders in English and Japanese for every message', () => {
    for (const key of MESSAGE_KEYS) {
      expect(placeholders('ja', key), key).toEqual(placeholders('en', key))
    }
  })

  it('has no empty entries', () => {
    for (const key of MESSAGE_KEYS) {
      expect(translate('en', key), key).not.toBe('')
      expect(translate('ja', key), key).not.toBe('')
    }
  })
})

describe('describeError', () => {
  it('words parse errors in the chosen language', () => {
    expect(describeError('en', { code: 'unknown-quality', suffix: 'xyz' })).toBe('Unknown chord type "xyz"')
    expect(describeError('ja', { code: 'no-root' })).toBe('音名（A〜G）から始めてください')
  })
})

describe('detectLang / isLang', () => {
  it('chooses Japanese only for Japanese locales', () => {
    expect(detectLang('ja-JP')).toBe('ja')
    expect(detectLang('ja')).toBe('ja')
    expect(detectLang('en-US')).toBe('en')
    expect(detectLang(undefined)).toBe('en')
  })

  it('guards stored values', () => {
    expect(isLang('ja')).toBe(true)
    expect(isLang('fr')).toBe(false)
    expect(isLang(undefined)).toBe(false)
  })
})
