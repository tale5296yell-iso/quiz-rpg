// 呼び笛の演出と結果の窓（M20 の D9）。どの画面の上にも重ねる（App が出す）。
// 光の軌跡は仲間の前後、名前はエリアの紋章入りリボンに描く。
// 1回目の笛は飛ばせない。2回目からは舞台を押すと結果へ。動きを減らす設定では、影絵 → 目を閉じた絵 → 結果 だけ。
// 状態はすでに保存済み（吹いた時点）。ここは見せるだけ。閉じると whistleSeen。

import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { whistleLineOf } from '../../../text/companions.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, WHISTLE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useReducedMotion } from '../../effects/useReducedMotion.ts'
import { duckBgm, playSfx } from '../../sound/player.ts'
import type { StoryUi } from '../../story/types.ts'
import { backdropUrl } from '../../view/artView.ts'
import {
  starRatio,
  type WhistleLine,
  type WhistlePhase,
  type WhistleResult,
  whistleResultLines,
  whistleTimeline,
} from '../../view/whistleView.ts'
import { WhistleIcon } from './WhistleIcon.tsx'
import { WhistleRibbon } from './WhistleRibbon.tsx'
import { createMagic } from './whistleMagic.ts'

// 光の時刻を各場面に合わせる。格上げやぬしの長い予兆でも開眼と光がずれないようにする。
const cues = {
  blow: 0,
  peer: 1.1,
  omen: 2,
  up: 2.38,
  approach: 3,
  closed: 4.45,
  open: 4.97,
  result: 6.42,
}
function useMagic(
  kind: WhistleResult['kind'],
  upgrade: boolean,
  phase: WhistlePhase,
  next: WhistlePhase,
  ms: number,
  reduced: boolean,
) {
  const back = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  const draw = useRef<ReturnType<typeof createMagic> | null>(null)
  const active = !reduced && phase !== 'result'
  useLayoutEffect(() => {
    if (!active || !back.current || !front.current) return
    draw.current = createMagic(back.current, front.current)
    return () => {
      draw.current = null
    }
  }, [active])
  useLayoutEffect(() => {
    const paint = draw.current
    if (!active || !paint || !ms) return
    const start = performance.now()
    const from = cues[phase],
      to = cues[next]
    let frame = 0,
      last = -Infinity
    const tick = (now: number) => {
      const u = Math.min(1, Math.max(0, (now - start) / ms))
      if (now - last >= 1000 / 32 || u === 1) {
        paint(from + (to - from) * u, kind, upgrade)
        last = now
      }
      if (u < 1) frame = requestAnimationFrame(tick)
    }
    tick(start)
    return () => cancelAnimationFrame(frame)
  }, [kind, upgrade, phase, next, ms, active])
  return { back, front, active }
}

export function WhistleOverlay({
  result,
  catalog,
  mode,
  story,
  onDone,
}: {
  readonly result: WhistleResult
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly story: StoryUi | null
  readonly onDone: () => void
}) {
  const reduced = useReducedMotion()
  const timeline = useMemo(
    () => whistleTimeline(result.kind, result.upgrade, reduced),
    [result.kind, result.upgrade, reduced],
  )
  const [step, setStep] = useState(0)
  const phase: WhistlePhase = timeline[step]?.phase ?? 'result'
  const kind = result.kind
  const magic = useMagic(
    kind,
    result.upgrade,
    phase,
    timeline[step + 1]?.phase ?? 'result',
    timeline[step]?.ms ?? 0,
    reduced,
  )
  const refill = starRatio(result.shards, result.cost)
  useEffect(() => {
    const ms = timeline[step]?.ms ?? 0
    if (phase === 'result') return
    const timer = window.setTimeout(() => setStep(step + 1), ms)
    return () => window.clearTimeout(timer)
  }, [step, phase, timeline])
  // 音（D9）：吹いたとき笛、予兆で来る子の音（ぬしは低いうなり・レアはきらきら）、目が開いたら ファンファーレ
  useEffect(() => {
    if (phase === 'blow') playSfx('whistle')
    // ぬしは予兆から目が開くまで 曲を下げる（試作「音楽が止まり 空が暗くなる」。D9）
    if (phase === 'omen' && kind === 'boss') duckBgm(4300)
    if (phase === 'omen')
      playSfx(kind === 'boss' ? 'boss' : kind === 'rare' && !result.upgrade ? 'rare' : 'encounter')
    else if (phase === 'up') playSfx('rare')
    else if (phase === 'approach' && kind === 'boss' && !reduced)
      for (const i of [1, 2, 3]) playSfx('hit', (2050 * i) / 3 - 300)
    else if (phase === 'open') playSfx(result.isNew ? 'whistleJoin' : 'levelUp')
  }, [phase, kind, result.upgrade, result.isNew, reduced])
  const skip = () => {
    if (!result.first && phase !== 'result') setStep(timeline.length - 1)
  }
  const fieldUrl = backdropUrl(result.field ?? undefined, ART_URLS)
  const name = result.monster.name
  const label = toPlainText(name)
  const headline = !result.isNew
    ? say(WHISTLE.again, { monster: name })
    : kind === 'boss'
      ? say(WHISTLE.bossJoined, { monster: name })
      : say(WHISTLE.joined, { monster: name })
  const lines = whistleResultLines(result)
  // 口ぐせ（ぬしは父との思い出のせりふ。K10・T12）
  const quote = whistleLineOf(result.monster.baseId, result.isNew)

  const deep = phase !== 'blow'
  const shown = phase === 'closed' || phase === 'open' || phase === 'result'
  const banner = kind === 'boss' ? WHISTLE.bossBanner : kind === 'rare' ? WHISTLE.rareBanner : null
  // 戦闘と同じ個別の倍率を、影絵から結果まで一度だけ適用する。
  const image = result.monster.art.image
  const art = image === undefined ? undefined : catalog.monsters[image]
  const frame = {
    '--wh-scale': kind === 'boss' ? 1.75 : Math.min(1.6, art?.battleScale ?? art?.scale ?? 1),
    '--wh-aspect': art?.aspect ?? 1,
  } as CSSProperties
  const stage = (
    <>
      <span className="wh-bg" aria-hidden="true">
        {fieldUrl !== null ? <img src={fieldUrl} alt="" draggable={false} /> : null}
      </span>
      <span className="wh-dim" aria-hidden="true" />
      <span className="wh-rays" aria-hidden="true" />
      {magic.active ? (
        <canvas className="wh-magic" ref={magic.back} width={540} height={960} />
      ) : null}
      <span className={`wh-mon ${shown ? '' : 'wh-mon-shadow'}`} aria-hidden="true">
        <MonsterArt
          art={result.monster.art}
          catalog={catalog}
          label={label}
          still
          className="wh-mon-art"
        />
      </span>
      {phase === 'blow' || phase === 'peer' ? (
        <span className="wh-whistle" aria-hidden="true">
          {/* 光った星から始める（今の保存は、もう かけらを使った後の値。M22 の D7） */}
          {story === null ? <WhistleIcon /> : <story.WhistleStar fill={1} className="ws-blow" />}
        </span>
      ) : null}
      {magic.active ? (
        <canvas className="wh-magic" ref={magic.front} width={540} height={960} />
      ) : null}
      <div className="wh-name" aria-hidden="true">
        <WhistleRibbon area={result.areaId} name={label} />
        {phase === 'open' && !reduced ? (
          <div className="wh-join">
            <Ruby text={say(result.isNew ? WHISTLE.revealNew : WHISTLE.revealAgain)} mode={mode} />
          </div>
        ) : null}
      </div>
      {banner !== null ? (
        <span className={`wh-banner ${kind === 'boss' ? 'wh-banner-boss' : ''}`}>
          <Ruby text={say(banner)} mode={mode} />
        </span>
      ) : null}
      {!result.first && phase !== 'result' ? (
        <span className="wh-hint">
          <Ruby text={say(WHISTLE.skipHint)} mode={mode} />
        </span>
      ) : null}
    </>
  )

  return (
    <div
      className={`wh-overlay wh-k-${kind} wh-p-${phase} ${deep ? 'wh-deep' : ''} ${reduced ? 'wh-reduced' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={toPlainText(say(WHISTLE.calling))}
    >
      <div className="wh-stage" data-area={result.areaId} style={frame}>
        {stage}
        {!result.first && phase !== 'result' ? (
          <button
            type="button"
            className="wh-skip"
            onClick={skip}
            aria-label={toPlainText(say(COMMON.skip))}
          />
        ) : null}
        {/* 結果：上から リボン・モンスター・せりふの吹き出し・窓 の4段（grid）。モンスターと窓は重ならない（UI レビュー 2026-12-12） */}
        {quote !== null ? (
          <p className="wh-say ruby-lines">
            <Ruby text={say(quote)} mode={mode} />
          </p>
        ) : null}
        <Window boss={kind === 'boss'} className="wh-card" ariaLive="polite">
          <h2 className="wh-result-title ruby-lines">
            <Ruby text={headline} mode={mode} />
          </h2>
          {lines.length > 0 ? (
            <ul className="wh-result-lines">
              {lines.map((line, i) => (
                <li
                  key={line.kind}
                  className={`wh-chip ruby-lines ${line.hi ? 'wh-chip-hi' : ''}`}
                  style={{ '--i': i } as CSSProperties}
                >
                  <Ruby text={lineText(line)} mode={mode} />
                </li>
              ))}
            </ul>
          ) : null}
          {/* 吹いた星は空になり、残りの かけらの分だけ満ち直す（1回目と、演出を見せない設定のとき） */}
          {story !== null && (result.first || reduced) ? (
            <div className="st-result-star">
              {reduced ? (
                <>
                  <story.WhistleStar fill={1} />
                  <span aria-hidden="true">→</span>
                </>
              ) : null}
              <story.WhistleStar fill={refill} from={0} />
            </div>
          ) : null}
          {result.first ? (
            <p className="wh-result-guide ruby-lines">
              <Ruby
                text={
                  story?.firstGuide(refill >= 1, result.cost - result.shards) ??
                  say(WHISTLE.guide, { n: result.cost })
                }
                mode={mode}
              />
            </p>
          ) : null}
          <CmdButton variant="primary" wide onClick={onDone}>
            <Ruby text={say(WHISTLE.ok)} mode={mode} />
          </CmdButton>
        </Window>
      </div>
    </div>
  )
}

/** 結果の札の文（何を出すかは whistleResultLines が決める） */
function lineText(line: WhistleLine): string {
  switch (line.kind) {
    case 'level':
      return say(WHISTLE.level, { n: line.n })
    case 'partyIn':
    case 'reserve':
    case 'hpKept':
      return say(WHISTLE[line.kind])
    case 'exp':
      return say(WHISTLE.exp, { n: line.n })
    case 'levelUp':
      return `${say(WHISTLE.levelUp, { n: line.n })}　${say(BATTLE.attackRise, line.attack)}`
    case 'bondUp':
      return say(WHISTLE.bondUp, { n: line.n })
    case 'bondNext':
      return say(WHISTLE.bondNext, { n: line.n, s: line.s })
    case 'shards':
      return say(WHISTLE.shardsGained, { n: line.n })
  }
}
