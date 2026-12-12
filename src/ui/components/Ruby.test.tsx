// <Ruby> の出力（M3 の D15：jsdom を使わず、react-dom/server で文字列にして確かめる）

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Ruby } from './Ruby.tsx'

const TEXT = '{日本|にほん}で{一番|いちばん} \\{たかい\\}'

describe('Ruby', () => {
  it('ふりがなモードでは ruby・rp・rt を出す', () => {
    expect(renderToStaticMarkup(<Ruby text={TEXT} mode="furigana" />)).toBe(
      '<bdi><ruby>日本<rp>(</rp><rt>にほん</rt><rp>)</rp></ruby>で' +
        '<ruby>一番<rp>(</rp><rt>いちばん</rt><rp>)</rp></ruby> {たかい}</bdi>',
    )
  })

  it('ふりがなが付く文は、flex の枠に置いても ばらけないよう1つの要素に包む。付かない文は包まない', () => {
    const html = renderToStaticMarkup(<Ruby text="ぬし3{体|たい}に {勝|か}つと" mode="furigana" />)
    expect(html.startsWith('<bdi>') && html.endsWith('</bdi>')).toBe(true)
    expect(renderToStaticMarkup(<Ruby text="スキル" mode="furigana" />)).toBe('スキル')
  })

  it('漢字モードでは ruby を出さず、文字だけにする', () => {
    expect(renderToStaticMarkup(<Ruby text={TEXT} mode="kanji" />)).toBe('日本で一番 {たかい}')
  })

  it('「★を」の間に、行を切らない印を入れる（★の後ろの数字や空白には入れない）', () => {
    const html = renderToStaticMarkup(<Ruby text="★を 1つ ★3 ★ だ" mode="kanji" />)
    expect(html).toBe('★\u2060を 1つ ★3 ★ だ')
  })

  it('記法が壊れていたら、元の文字列をそのまま出す', () => {
    expect(renderToStaticMarkup(<Ruby text="{壊|" mode="furigana" />)).toBe('{壊|')
  })

  it('HTML として特別な文字はエスケープされる', () => {
    expect(renderToStaticMarkup(<Ruby text="<b>" mode="kanji" />)).toBe('&lt;b&gt;')
  })
})
