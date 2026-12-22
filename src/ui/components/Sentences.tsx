// 1文ごとに行を変えて見せる問題文と解説（text/sentences.ts）。窓（.msg-body）に収まらないときだけ、行を変えずに続ける。
// 長い問題を背の低い画面で出すと、改行した分だけ はみ出して、終わりの文が隠れるため。

import { useLayoutEffect, useRef } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { quizSentences } from '../../text/sentences.ts'
import { Ruby } from './Ruby.tsx'

export function Sentences({ text, mode }: { readonly text: string; readonly mode: DisplayMode }) {
  const ref = useRef<HTMLSpanElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: 文か表示モードが替わるたびに測り直す
  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current
      const box = el?.closest('.msg-body')
      if (el === null || box === null || box === undefined) return
      el.classList.remove('ruby-flow')
      el.classList.toggle('ruby-flow', box.scrollHeight > box.clientHeight + 1)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [text, mode])
  return (
    <span ref={ref}>
      <Ruby text={quizSentences(text, mode)} mode={mode} />
    </span>
  )
}
