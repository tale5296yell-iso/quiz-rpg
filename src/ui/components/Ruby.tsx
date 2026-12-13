// ふりがな記法の文字列を表示する（design.md 4.12・8.6）。
// ふりがなモードでは <ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>、漢字モードでは文字だけを出す。
// ふりがなが付く文は <bdi> 1つに包む。包まないと、flex・grid の枠に直接置いたとき、漢字とかなが別々の部品として
// 並べられて文がばらばらになる（「ぬし3／体／に／勝／つと」「戻 る」。いその指摘 2026-12-12）。
// span にしないのは、「枠の中の span」への見た目の決まりに当たって字の大きさが変わるのを避けるため。
// 記法が壊れているとき（検証を通っていれば起きない）は、元の文字列をそのまま出す。

import { Fragment } from 'react'
import { isRubySeg, parseFurigana } from '../../data/furigana.ts'
import type { DisplayMode } from '../../game/types.ts'

export type RubyProps = {
  readonly text: string
  readonly mode: DisplayMode
}

/**
 * 「★を」の★と助詞の間で行を切らない。★は記号なので、word-break: keep-all でも後ろで切れてしまう。
 * 間に、幅のない「切らない印」（U+2060）を入れる
 */
export function glueStar(text: string): string {
  return text.replace(/★(?=[ぁ-ん])/g, '★\u2060')
}

export function Ruby({ text, mode }: RubyProps) {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return <>{text}</>
  const furigana = mode !== 'kanji' && parsed.segs.some(isRubySeg)
  const body = (
    <>
      {parsed.segs.map((seg, i) => {
        // 正規形なので、同じ位置の seg は描画のたびに同じ（index をキーにしてよい）
        const key = i
        if (!isRubySeg(seg)) return <Fragment key={key}>{glueStar(seg.t)}</Fragment>
        if (mode === 'kanji') return <Fragment key={key}>{seg.base}</Fragment>
        return (
          <ruby key={key}>
            {seg.base}
            <rp>(</rp>
            <rt>{seg.ruby}</rt>
            <rp>)</rp>
          </ruby>
        )
      })}
    </>
  )
  // 改行（breakSentences）のある文は、置き場所の決まりによらず行を変えて見せる
  if (text.includes('\n')) return <bdi className="ruby-break">{body}</bdi>
  return furigana ? <bdi>{body}</bdi> : body
}
