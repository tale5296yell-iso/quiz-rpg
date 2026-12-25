// 手紙の書体に、手紙の字が全部入っているか（文を直して pnpm letter-font を忘れたら落ちる。M22 の D5）。

import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LETTER_FONTS, MAX_LETTER_FONT_BYTES } from './letter-font.ts'

describe.each(LETTER_FONTS)('手紙の書体（$woff2）', ({ chars, glyphs, woff2 }) => {
  it('手紙で使う字が、すべて入っている', () => {
    expect(readFileSync(glyphs, 'utf8').trim()).toBe(chars)
  })
  it('大きさが上限に収まる', () => {
    expect(statSync(woff2).size).toBeLessThanOrEqual(MAX_LETTER_FONT_BYTES)
  })
})
