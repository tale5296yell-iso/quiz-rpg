// 呼び笛の演出と結果の窓（M20 の D9）。どの画面の上にも重ねる（App が出す）。
// 流れ：予兆の光（ふつう白・レア虹・ぬしは暗く）→ 影絵 → 絵（opacity で入れ替える）→ 結果の窓。
// 1回目の笛は飛ばせない。2回目からはタップで結果の窓へ。動きを減らす設定では、光の揺れをなくし、影絵 → 絵 の切り替えだけ。
// 状態はすでに保存済み（吹いた時点）。ここは見せるだけ。閉じると whistleSeen。

import { useEffect, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useReducedMotion } from '../../effects/useReducedMotion.ts'
import { playSfx } from '../../sound/player.ts'
import { type WhistleResult, whistleGlow } from '../../view/whistleView.ts'
import { WhistleIcon } from './WhistleIcon.tsx'

type Phase = 'call' | 'reveal' | 'result'

/** 各場面の長さ（ms）。ぬしは予兆を長く */
const CALL_MS = { zako: 1500, rare: 1900, boss: 2400 } as const
const REVEAL_MS = 1100
const REDUCED_MS = 500

export function WhistleOverlay({
  result,
  catalog,
  mode,
  onDone,
}: {
  readonly result: WhistleResult
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onDone: () => void
}) {
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState<Phase>('call')
  // 音（M20 の D9）：吹いたとき笛、影絵が出たとき来る子の音（ぬしは低いうなり・レアはきらきら）、結果で ファンファーレ
  useEffect(() => {
    if (phase === 'call') playSfx('whistle')
    else if (phase === 'reveal')
      playSfx(result.kind === 'boss' ? 'boss' : result.kind === 'rare' ? 'rare' : 'encounter')
    else playSfx(result.isNew ? 'whistleJoin' : 'levelUp')
  }, [phase, result.kind, result.isNew])
  useEffect(() => {
    if (phase === 'result') return
    const ms = reduced ? REDUCED_MS : phase === 'call' ? CALL_MS[result.kind] : REVEAL_MS
    const timer = window.setTimeout(() => setPhase(phase === 'call' ? 'reveal' : 'result'), ms)
    return () => window.clearTimeout(timer)
  }, [phase, reduced, result.kind])
  const skip = () => {
    if (!result.first && phase !== 'result') setPhase('result')
  }
  const glow = whistleGlow(result.kind)
  const name = result.monster.name
  const label = toPlainText(name)
  const headline = !result.isNew
    ? say(WHISTLE.again, { monster: name })
    : result.kind === 'boss'
      ? say(WHISTLE.bossJoined, { monster: name })
      : say(WHISTLE.joined, { monster: name })
  const lines: string[] = []
  if (result.isNew) {
    lines.push(say(WHISTLE.level, { n: result.levelTo }))
    if (result.inParty) lines.push(say(WHISTLE.partyIn))
  } else {
    if (result.expGained > 0) lines.push(say(WHISTLE.exp, { n: result.expGained }))
    if (result.levelTo > result.levelFrom) lines.push(say(WHISTLE.levelUp, { n: result.levelTo }))
    if (result.bondTo > result.bondFrom) lines.push(say(WHISTLE.bondUp, { n: result.bondTo }))
    else if (result.nextBondIn !== null)
      lines.push(say(WHISTLE.bondNext, { n: result.nextBondIn, s: result.bondTo + 1 }))
  }
  if (result.shardsGained > 0) lines.push(say(WHISTLE.shardsGained, { n: result.shardsGained }))

  return (
    <div
      className={`wh-overlay wh-${glow} wh-${phase} ${reduced ? 'wh-reduced' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={toPlainText(say(WHISTLE.calling))}
    >
      {phase !== 'result' ? (
        <button
          type="button"
          className="wh-stage"
          onClick={skip}
          aria-label={toPlainText(say(COMMON.skip))}
        >
          <span className="wh-light" aria-hidden="true" />
          <span className="wh-art" aria-hidden="true">
            <span className="wh-art-color">
              <MonsterArt
                art={result.monster.art}
                catalog={catalog}
                label={label}
                still
                className="wh-art-box"
              />
            </span>
            <span className="wh-art-shadow">
              <MonsterArt
                art={result.monster.art}
                catalog={catalog}
                label={label}
                still
                className="wh-art-box"
              />
            </span>
          </span>
          <span className="wh-whistle" aria-hidden="true">
            <WhistleIcon />
          </span>
          <span className="wh-calling ruby-lines">
            <Ruby text={say(WHISTLE.calling)} mode={mode} />
          </span>
        </button>
      ) : (
        <Window
          className={`wh-card ${result.kind === 'boss' ? 'wh-card-boss' : ''}`}
          ariaLive="polite"
        >
          <div className="wh-result-art">
            <MonsterArt
              art={result.monster.art}
              catalog={catalog}
              label={label}
              still
              className="wh-art-box"
            />
          </div>
          <h2 className="wh-result-title ruby-lines">
            <Ruby text={headline} mode={mode} />
          </h2>
          {lines.length > 0 ? (
            <ul className="wh-result-lines">
              {lines.map((line) => (
                <li key={line} className="ruby-lines">
                  <Ruby text={line} mode={mode} />
                </li>
              ))}
            </ul>
          ) : null}
          {result.first ? (
            <p className="wh-result-guide ruby-lines">
              <Ruby text={say(WHISTLE.guide, { n: result.cost })} mode={mode} />
            </p>
          ) : null}
          <CmdButton variant="primary" wide onClick={onDone}>
            <Ruby text={say(WHISTLE.ok)} mode={mode} />
          </CmdButton>
        </Window>
      )}
    </div>
  )
}
