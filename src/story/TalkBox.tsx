// 会話の文の入れ物（M22。いその指摘 2026-12-14：せりふと地の文の区別が付きづらい）。
// せりふは金の枠の窓（いそは茶色で、名札が右）、地の文は枠のない字幕。文の位置は、どれも同じ。

import type { ReactNode } from 'react'
import type { StoryWho } from '../text/story.ts'
import { Window } from '../ui/components/Window.tsx'

export function TalkBox({
  who,
  className = '',
  children,
}: {
  readonly who: StoryWho
  readonly className?: string
  readonly children: ReactNode
}) {
  if (who === 'narration') return <div className={`st-win st-plain ${className}`}>{children}</div>
  return (
    <Window className={`st-win ${who === 'iso' ? 'st-win-iso' : ''} ${className}`}>
      {children}
    </Window>
  )
}
