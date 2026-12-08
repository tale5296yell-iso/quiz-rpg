// ふりがな記法の文字列を表示する（design.md 4.12・8.6）。
// ふりがなモードでは <ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>、漢字モードでは文字だけを出す。
// 記法が壊れているとき（検証を通っていれば起きない）は、元の文字列をそのまま出す。

import { Fragment } from 'react'
import { isRubySeg, parseFurigana } from '../../data/furigana.ts'
import type { DisplayMode } from '../../game/types.ts'

export type RubyProps = {
  readonly text: string
  readonly mode: DisplayMode
}

export function Ruby({ text, mode }: RubyProps) {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return <>{text}</>
  return (
    <>
      {parsed.segs.map((seg, i) => {
        // 正規形なので、同じ位置の seg は描画のたびに同じ（index をキーにしてよい）
        const key = i
        if (!isRubySeg(seg)) return <Fragment key={key}>{seg.t}</Fragment>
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
}
