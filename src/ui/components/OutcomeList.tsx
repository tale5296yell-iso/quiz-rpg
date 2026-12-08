// 勝利・敗北の画面で共通の欄：経験値、レベルアップ、覚えた呪文（説明つき）（M3 の 2.4、M9 の D11）。
// 呪文を覚えたときは、その説明をいちばん上に大きく出す（D2）。
// 育ったこと（レベルアップ・最大値の増え・次のレベルまで）は、負けても消さない（M9 の D11）。
// 行は 0.35 秒ずつ順に出す（theme.css の .rrow の --d。reduced-motion では一度に）。

import type { CSSProperties } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { OUTCOME } from '../../text/screens.ts'
import type { OutcomeView } from '../view/outcomeView.ts'
import { Icon } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'
import { Window } from './Window.tsx'

/** 行の出る順（0 から） */
export const rowDelay = (d: number) => ({ '--d': d }) as CSSProperties

export function LearnedSpells({
  view,
  mode,
}: {
  readonly view: OutcomeView
  readonly mode: DisplayMode
}) {
  if (view.spellsLearned.length === 0) return null
  return (
    <>
      {view.spellsLearned.map((spell) => (
        <Window key={spell} className="reward q-glow">
          <p className="rline ruby-lines msg-em" style={{ fontSize: 19 }}>
            <Ruby
              text={say(OUTCOME.spellLearned, { spell: say(SPELL_TEXT[spell].name) })}
              mode={mode}
            />
          </p>
          <p className="rline ruby-lines" style={rowDelay(1)}>
            <Ruby text={say(SPELL_TEXT[spell].learned)} mode={mode} />
          </p>
          <p className="rline ruby-lines msg-sub" style={rowDelay(2)}>
            <Ruby text={say(OUTCOME.noAttack)} mode={mode} />
          </p>
        </Window>
      ))}
    </>
  )
}

/** ごほうびの行（経験値 → レベルアップと最大値の増え → 次のレベルまで）。start は最初の行の順 */
export function OutcomeList({
  view,
  mode,
  start = 0,
}: {
  readonly view: OutcomeView
  readonly mode: DisplayMode
  readonly start?: number
}) {
  let d = start
  return (
    <Window className="reward">
      {view.exp > 0 ? (
        <div className="rrow" style={rowDelay(d++)}>
          <Icon name="star" />
          <span className="rrow-label">
            <Ruby text={say(OUTCOME.exp, { exp: view.exp })} mode={mode} />
          </span>
          <span />
        </div>
      ) : null}
      {view.levelUp !== null ? (
        <>
          <div className="rrow rrow-lv" style={rowDelay(d++)}>
            <Icon name="up" />
            <span className="rrow-value">
              <Ruby text={say(OUTCOME.levelUp, { level: view.levelUp.to })} mode={mode} />
            </span>
            <span />
          </div>
          <p className="rnote" style={rowDelay(d++)}>
            <Ruby
              text={say(OUTCOME.growth, { hp: view.levelUp.maxHpGain, mp: view.levelUp.maxMpGain })}
              mode={mode}
            />
          </p>
        </>
      ) : null}
      <p className="rline msg-sub" style={rowDelay(d++)}>
        <Ruby
          text={
            view.toNextLevel === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: view.toNextLevel })
          }
          mode={mode}
        />
      </p>
    </Window>
  )
}
