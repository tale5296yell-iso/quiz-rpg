// 文字送りの表示（M9 の D3）。何単位まで出すかは typewriter.ts の純粋関数が決め、ここは時間を進めて描くだけ。
// startedAt（performance.now の値）を渡すと、その時刻からの経過で出す（cue の文。全文を出すタップは playback が持つ）。
// 渡さなければ、描き始めた時刻から出す（cue のない「どの ジャンルで たたかう？」）。

import { useEffect, useState } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { useReducedMotion } from '../effects/useReducedMotion.ts'
import { partialText, typeUnits, visibleUnits } from '../view/typewriter.ts'
import { Ruby } from './Ruby.tsx'

export type TypeTextProps = {
  readonly text: string
  readonly mode: DisplayMode
  readonly startedAt?: number
  readonly revealed?: boolean
}

export function TypeText({ text, mode, startedAt, revealed = false }: TypeTextProps) {
  const reduced = useReducedMotion()
  const [ownStart] = useState(() => performance.now())
  const start = startedAt ?? ownStart
  const [now, setNow] = useState(() => performance.now())
  const total = typeUnits(text).length
  const shown = visibleUnits(text, now - start, revealed, reduced)
  const done = shown >= total

  useEffect(() => {
    if (done) return
    let frame = 0
    const tick = () => {
      setNow(performance.now())
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [done])

  return (
    <>
      {/* 読み上げには全文を渡し、見た目だけ文字を送る */}
      <span className="sr-only">
        <Ruby text={text} mode={mode} />
      </span>
      <span aria-hidden="true">
        <Ruby text={done ? text : partialText(text, shown)} mode={mode} />
      </span>
    </>
  )
}
