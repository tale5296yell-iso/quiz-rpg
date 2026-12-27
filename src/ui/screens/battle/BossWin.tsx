// ぬしに勝った瞬間（いその決定 2026-12-14「A案」）。戦闘の枠（HP・仲間の帯・4択）を外して、ぬしの部屋だけにする。
// 白く光る → 軽く頭を下げる ぬし（顔はいつもの顔。いその決定 2026-12-14）→ 「〇〇に 勝った！」を1回だけ → ひと呼吸おいて、最後の問題の答えと解説を下に小さく。
// 押すと、字と光が引いて、ぬしは消えずに次へ続く（物語の版では、同じ部屋の同じ所で「まいった」と話しだす。
// 部屋と ぬしの置き方は src/story/story.css の .st-bg・.st-mon-boss と同じ）。見た目は theme/bossWin.css。

import { useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog, Monster } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Sentences } from '../../components/Sentences.tsx'
import { useReducedMotion } from '../../effects/useReducedMotion.ts'

/** 「勝った！」を必ず見せる時間（ミリ秒）。答えた勢いの連打で飛ばさない */
const HOLD_MS = { full: 1500, reduced: 700 } as const
/** 字と光が引いて、部屋が元の明るさに戻るまで（bossWin.css の .bw-out） */
const OUT_MS = 420

export function BossWin({
  toHall,
  monster,
  catalog,
  background,
  night,
  answer,
  explanation,
  mode,
  onNext,
}: {
  readonly toHall: boolean
  readonly monster: Monster
  readonly catalog: ArtCatalog
  readonly background: string | null
  /** 物語の夜の部屋（ぬしの体にも、部屋の色をうっすらのせる） */
  readonly night: boolean
  readonly answer: string
  readonly explanation: string
  readonly mode: DisplayMode
  readonly onNext: () => void
}) {
  const reduced = useReducedMotion()
  const shownAt = useRef<number | null>(null)
  useEffect(() => {
    shownAt.current = performance.now()
  }, [])
  const [leaving, setLeaving] = useState(false)
  const sent = useRef(false)
  const next = useRef(onNext)
  useEffect(() => {
    next.current = onNext
  })
  useEffect(() => {
    // 広間を残している間に端末の動きの設定が変わっても、次へ進むのは一度だけ。
    if (!leaving || sent.current) return
    const timer = window.setTimeout(
      () => {
        sent.current = true
        next.current()
      },
      reduced ? 0 : OUT_MS,
    )
    return () => window.clearTimeout(timer)
  }, [leaving, reduced])
  const onTap = () => {
    if (shownAt.current === null) return
    if (performance.now() - shownAt.current < HOLD_MS[reduced ? 'reduced' : 'full']) return
    setLeaving(true)
  }
  return (
    <div className={`bw ${leaving ? 'bw-out' : ''}`} data-castle={toHall}>
      <div className="bw-room">
        {background === null ? null : <img src={background} alt="" draggable={false} />}
      </div>
      <div className="bw-light" aria-hidden="true">
        <i />
      </div>
      <div className={`bw-mon ${night ? 'bw-night' : ''}`}>
        <MonsterArt
          art={monster.art}
          catalog={catalog}
          label={toPlainText(monster.name)}
          className="bw-art"
          emojiClassName="text-8xl"
        />
      </div>
      <h1
        className="bw-title"
        aria-label={toPlainText(say(BATTLE.defeated, { monster: monster.name }))}
      >
        <span>
          <Ruby text={say(BATTLE.bossWonName, { monster: monster.name })} mode={mode} />
        </span>
        <b>
          <Ruby text={say(BATTLE.bossWon)} mode={mode} />
        </b>
      </h1>
      <div className="bw-note">
        <p className="bw-answer">
          <small>
            <Ruby text={say(BATTLE.answer)} mode={mode} />
          </small>
          <Ruby text={answer} mode={mode} />
        </p>
        <p className="ruby-lines">
          <Sentences text={explanation} mode={mode} />
        </p>
      </div>
      <i className="bw-next" aria-hidden="true">
        ▼
      </i>
      <i className="bw-flash" aria-hidden="true" />
      <button
        type="button"
        className="bw-tap"
        onClick={onTap}
        aria-label={toPlainText(say(BATTLE.next))}
      />
    </div>
  )
}
