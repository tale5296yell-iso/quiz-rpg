// <Ruby> の出力（M3 の D15：jsdom を使わず、react-dom/server で文字列にして確かめる）

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Ruby } from './Ruby.tsx'

const TEXT = '{日本|にほん}で{一番|いちばん} \\{たかい\\}'

describe('Ruby', () => {
  it('ふりがなモードでは ruby・rp・rt を出す', () => {
    expect(renderToStaticMarkup(<Ruby text={TEXT} mode="furigana" />)).toBe(
      '<ruby>日本<rp>(</rp><rt>にほん</rt><rp>)</rp></ruby>で' +
        '<ruby>一番<rp>(</rp><rt>いちばん</rt><rp>)</rp></ruby> {たかい}',
    )
  })

  it('漢字モードでは ruby を出さず、文字だけにする', () => {
    expect(renderToStaticMarkup(<Ruby text={TEXT} mode="kanji" />)).toBe('日本で一番 {たかい}')
  })

  it('記法が壊れていたら、元の文字列をそのまま出す', () => {
    expect(renderToStaticMarkup(<Ruby text="{壊|" mode="furigana" />)).toBe('{壊|')
  })

  it('HTML として特別な文字はエスケープされる', () => {
    expect(renderToStaticMarkup(<Ruby text="<b>" mode="kanji" />)).toBe('&lt;b&gt;')
  })
})
