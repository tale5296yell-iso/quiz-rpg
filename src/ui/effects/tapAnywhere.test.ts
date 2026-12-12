import { describe, expect, it } from 'vitest'
import { OWN_TAP_SELECTOR, tapAdvances } from './tapAnywhere.ts'

/** closest の返す値だけを決めた、押された所の見本 */
const target = (insideOwn: boolean) => ({
  closest: (selector: string) => (selector === OWN_TAP_SELECTOR && insideOwn ? {} : null),
})

describe('画面のどこを押しても［次へ］', () => {
  it('背景・空いた所なら進む', () => {
    expect(tapAdvances(target(false))).toBe(true)
  })
  it('ボタン・開いている窓の中なら進まない（その部品の働きだけ）', () => {
    expect(tapAdvances(target(true))).toBe(false)
    expect(OWN_TAP_SELECTOR).toContain('button')
    expect(OWN_TAP_SELECTOR).toContain('[role="dialog"]')
  })
  it('窓の外の暗い所（窓を閉じる所）でも進まない。戦闘中に開くミッションの窓は、外側に .qmodal を持つ', () => {
    expect(OWN_TAP_SELECTOR.split(', ')).toContain('.qmodal')
  })
  it('押された所が分からなければ進まない', () => {
    expect(tapAdvances(null)).toBe(false)
  })
})
