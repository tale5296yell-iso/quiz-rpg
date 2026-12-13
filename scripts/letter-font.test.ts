// 手紙の書体に、手紙の字が全部入っているか（文を直して pnpm letter-font を忘れたら落ちる。M22 の D5）。

import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LETTER_FONT, MAX_LETTER_FONT_BYTES, neededGlyphs } from './letter-font.ts'

describe('手紙の書体', () => {
  it('手紙で使う字が、すべて入っている', () => {
    const have = new Set(readFileSync(LETTER_FONT.glyphs, 'utf8').trim())
    expect([...neededGlyphs()].filter((ch) => !have.has(ch))).toEqual([])
  })
  it('大きさが上限に収まる', () => {
    expect(statSync(LETTER_FONT.woff2).size).toBeLessThanOrEqual(MAX_LETTER_FONT_BYTES)
  })
})
