// ぬしと話し終えてから、戦闘の画面へ入るまで（いその指摘 2026-12-14「会話 → 勝負をしかけてきた → 戦闘画面、の
// 真ん中が抜けている」）。窓が閉じて部屋が暗くなり、うなりとともに ぬしが手前へ迫り、赤い帯が出て、戦闘の画面へ溶ける。
// ぬしの動きと、場面ごと消える所は story.css の st-challenge。ここは、音と、帯と、光だけ。

import { useEffect, useState } from 'react'
import type { DisplayMode } from '../game/types.ts'
import { STORY_LABEL } from '../text/story.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { playSfx, setSceneBgm } from '../ui/sound/player.ts'
import { afterVisible } from './visibleTimer.ts'

/** 始まってから戦闘の画面になるまで（ミリ秒）。reduced は、動きを減らす設定のとき（帯を読む時間だけ） */
export const CHALLENGE_MS = { full: 2300, reduced: 1500 } as const
/** 会話の終わりの連打で飛ばさない時間 */
export const CHALLENGE_HOLD_MS = 900
/** うなり → ぬしの曲（うなりが消えるころに入り、そのまま戦闘の画面へ続く） */
const GROWL_MS = 250
const BGM_MS = 1000

/** ぬしの後ろ：部屋を暗くし、まわりから ぬしへ向かう線 */
export function ChallengeBack() {
  return (
    <div className="st-ch-back" aria-hidden="true">
      <i />
    </div>
  )
}

export function ChallengeBand({
  name,
  mode,
}: {
  readonly name: string
  readonly mode: DisplayMode
}) {
  const [loud, setLoud] = useState(false)
  useEffect(() => setSceneBgm(loud ? 'boss' : null), [loud])
  useEffect(() => {
    const cancelGrowl = afterVisible(GROWL_MS, () => playSfx('boss'))
    const cancelMusic = afterVisible(BGM_MS, () => setLoud(true))
    return () => {
      cancelGrowl()
      cancelMusic()
    }
  }, [])
  return (
    <>
      <i className="st-ch-flash" aria-hidden="true" />
      <p className="st-ch-band" aria-live="assertive">
        <span>
          <Ruby text={`${name}が`} mode={mode} />
        </span>
        <b>
          <Ruby text={STORY_LABEL.challenge} mode={mode} />
        </b>
      </p>
    </>
  )
}
