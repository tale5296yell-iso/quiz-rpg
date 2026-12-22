// 文字送りの表示（M9 の D3。M22 で作り直した）。
// 全文を はじめから置いて場所を決め、1字ずつ順に見えるようにする（CSS の animation-delay）。
// 出た分だけを描くと、行の端で「いつ」まで出た語が、次の字で次の行へ飛び移って見える（いその指摘 2026-12-14）。
// startedAt（performance.now の値）を渡すと、その時刻からの経過で出す（cue の文。全文を出すタップは playback が持つ）。
// 渡さなければ、描き始めた時刻から出す。文が変わるときは、呼ぶ側が key を変えて作り直す。

import { type CSSProperties, useState } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { useReducedMotion } from '../effects/useReducedMotion.ts'
import { typeUnits } from '../view/typewriter.ts'
import { glueStar, Ruby } from './Ruby.tsx'

export type TypeTextProps = {
  readonly text: string
  readonly mode: DisplayMode
  readonly startedAt?: number
  readonly timeScale?: number
  readonly revealed?: boolean
}

const startAt = (ms: number) => ({ '--at': `${Math.round(ms)}ms` }) as CSSProperties

export function TypeText({
  text,
  mode,
  startedAt,
  timeScale = 1,
  revealed = false,
}: TypeTextProps) {
  const reduced = useReducedMotion()
  /** 描き始めたときに、もう過ぎていた時間（先の時刻を渡されたら負。その時刻まで待って出す） */
  const [passed] = useState(() => (startedAt === undefined ? 0 : performance.now() - startedAt))
  const units = typeUnits(glueStar(text))
  const furigana = mode !== 'kanji' && units.some((u) => u.ruby !== null)
  const body = units.map((unit, i) => {
    // 文が変わるときは部品ごと作り直すので、同じ位置の字は いつも同じ（index を key にしてよい）
    const key = i
    if (unit.ruby === null || !furigana) {
      // ふりがなを出さないときは、漢字の塊も1字ずつ
      const chars = [...unit.text]
      return chars.map((ch, c) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: 同じ位置の字は いつも同じ
          key={`${key}-${c}`}
          className="type-ch"
          style={startAt((unit.at + (unit.ms * c) / chars.length) * timeScale - passed)}
        >
          {ch}
        </span>
      ))
    }
    return (
      <ruby key={key} className="type-ch" style={startAt(unit.at * timeScale - passed)}>
        {unit.text}
        <rp>(</rp>
        <rt>{unit.ruby}</rt>
        <rp>)</rp>
      </ruby>
    )
  })
  return (
    <>
      {/* 読み上げには全文を渡し、見た目だけ文字を送る */}
      <span className="sr-only">
        <Ruby text={text} mode={mode} />
      </span>
      <span aria-hidden="true" className={revealed || reduced ? undefined : 'type-run'}>
        {text.includes('\n') ? (
          <bdi className="ruby-break">{body}</bdi>
        ) : furigana ? (
          <bdi>{body}</bdi>
        ) : (
          body
        )}
      </span>
    </>
  )
}
