// 戦闘の舞台（M9 の D2・D5、M19 の D11）：背景の絵、敵、名札と弱点・とくい、敵の HP（知恵比べは「あと ○問」）、
// 進み具合、設定、舞台の上の案内、敵のまわりの演出。仲間の顔は舞台に重ねず、すぐ下の なかまの帯に出す。
// 判断は battleView・sceneView（純粋関数）。ここは表示に徹する。

import { type CSSProperties, type ReactNode, useLayoutEffect, useMemo, useRef } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode, GenreId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { COMMON, OUTCOME, STAGE } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { GenreIcon, Icon } from '../../components/Icon.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { AllyEffect } from '../../effects/ally/AllyEffect.tsx'
import { enemyStrike } from '../../effects/enemyVisual.ts'
import type { Cue } from '../../effects/timeline.ts'
import { backdropUrl } from '../../view/artView.ts'
import type { BattleView } from '../../view/battleView.ts'
import { bossHp } from '../../view/bossHp.ts'
import { enemyFooting, enemyLook } from '../../view/sceneView.ts'
import { MonsterFx } from './BattleFx.tsx'
import { EnemyAttack, prepareBattlePaint, prepareSweeps } from './EnemyAttack.tsx'
import { MaouAura } from './MaouAura.tsx'

type Props = {
  readonly view: BattleView
  readonly catalog: ArtCatalog
  readonly backdrop: string | undefined
  /** 物語で決まっている部屋の絵（あれば backdrop の代わりに出す） */
  readonly room?: string | null
  /** 背景の見せる位置（art.json の focusY。0〜1） */
  readonly focusY: number
  readonly enemyHp: number
  readonly weakness: GenreId | null
  readonly cue: Cue | null
  readonly cueIndex: number
  readonly cueStartedAt: number | null
  readonly mode: DisplayMode
  readonly onSettings: () => void
  /** 舞台の上の案内（出題中・結果表示の吹き出し） */
  readonly tip: { readonly text: string; readonly danger: boolean } | null
  /** 右上の角に置くもの（ミッションの王冠の札と「たっせい！」の知らせ。M13 の 7.2） */
  readonly corner?: ReactNode
}

/**
 * ぬしごとの寄り方（絵ごとに体の形が違うため。いその指摘 2026-12-11：シシオウは等身が高く、同じ寄り方では顔が小さかった）。
 * zoom は絵の高さの倍率。書いていない ぬしは 0.855（いその指摘 2026-12-11：少し大きすぎた。0.95 → その0.9倍）。
 * 名札・HP ゲージから仲間の帯までに収まる高さを上限にする（battle.css の .mon-stage-boss）
 */
const BOSS_FRAMING: Readonly<Record<string, { readonly zoom: number }>> = {
  // エイゴン（内部の id は、入れ替える前の oodakon のまま。保存データに入っているため）。いそが写真で選んだ（2026-12-12）。
  oodakon: { zoom: 0.8 },
  // 描き直した絵（前足を突き出した構図。いそが写真で選んだ、2026-12-12）。1.03 を超えると爪が仲間の帯に隠れる
  shishiou: { zoom: 0.95 },
  // テンモンの角と星飾りが名札にかからないよう、上端を保ったまま約1割寄せる。
  tenmon: { zoom: 0.94 },
}

function bossFraming(baseId: string): CSSProperties | undefined {
  const f = BOSS_FRAMING[baseId]
  if (f === undefined) return undefined
  return { '--boss-zoom': String(f.zoom) } as CSSProperties
}

export function BattleScene({
  view,
  catalog,
  backdrop,
  room = null,
  focusY,
  enemyHp,
  weakness,
  cue,
  cueIndex,
  cueStartedAt,
  mode,
  onSettings,
  tip,
  corner,
}: Props) {
  const genre = cue?.ally?.genres[0]
  const isBoss = view.battle.isBoss
  useLayoutEffect(() => {
    if (isBoss) void prepareSweeps()
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) prepareBattlePaint()
  }, [isBoss])
  const strike = useMemo(() => enemyStrike(cue, view.monster.baseId), [cue, view.monster.baseId])
  const stageRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const hasTip = tip !== null
  // ふりがなや画面幅で案内の行数が変わる。ぬしは案内の上、道中の敵は下に収める。
  useLayoutEffect(() => {
    const stage = stageRef.current
    const bubble = tipRef.current
    const scene = stage?.parentElement
    if (!hasTip || !stage || !bubble || !scene) return
    const measure = () => {
      if (isBoss) {
        stage.style.setProperty('--boss-tip-space', `${bubble.offsetHeight + 6}px`)
        return
      }
      const room = stage.offsetTop + stage.offsetHeight - bubble.offsetTop - bubble.offsetHeight
      stage.style.setProperty('--tip-room', `${Math.max(40, room - 5)}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scene)
    observer.observe(bubble)
    return () => {
      observer.disconnect()
      stage.style.removeProperty('--tip-room')
      stage.style.removeProperty('--boss-tip-space')
    }
  }, [hasTip, isBoss])
  const look = enemyLook(
    cue,
    cueIndex,
    enemyHp,
    isBoss,
    view.battle.isTutorial,
    view.battle.phase === 'won',
  )
  const url = room ?? backdropUrl(backdrop, ART_URLS)
  const revealing = cue?.kind === 'weaknessRevealed' || cue?.kind === 'miyaburu'
  const weaknessGlow = (cue === null && view.highlight === 'weaknessField') || revealing
  // 敵の得意（N13）：再生中は cue の値（判明の cue より先に変わらないように）
  const favorite =
    cue === null ? view.enemyFavorite : cue.favoriteKnown ? view.monster.favorite : null
  const gauge = bossHp(view.battle, view.enemyMaxHp, enemyHp, cue)
  const meter = view.bossBreak
  const charge = gauge?.value === 0 ? 0 : (gauge?.charge ?? meter?.charge ?? 0)
  const last = cue?.attack?.hits.at(-1)
  const heavyHit =
    last &&
    last.amount > 0 &&
    last.enemyHp === enemyHp &&
    (cue?.attackKind !== 'normal' || gauge?.breaking || gauge?.burst || (isBoss && enemyHp === 0))
  // 知恵比べと勝利後も舞台で話す魔王には、倒れたときの光の粒を出さない
  const beatenNow =
    cue === null && enemyHp === 0 && !view.battle.isTutorial && view.monster.baseId !== 'maou'
  return (
    <div className="scene">
      {url !== null ? (
        <img
          className="scene-bg"
          src={url}
          alt=""
          draggable={false}
          style={{ objectPosition: `50% ${Math.round(focusY * 100)}%` }}
        />
      ) : null}
      <div className="scene-shade" />
      {cue?.attack && cue.attack.total > 0 && cue.attackKind !== 'normal' ? (
        <div
          className="bfx-focus"
          aria-hidden="true"
          style={{ animationDuration: `${cue.attack.durationMs}ms` }}
        />
      ) : null}

      <button
        type="button"
        className="scene-gear"
        onClick={onSettings}
        aria-label={toPlainText(say(COMMON.settings))}
      >
        <span>
          <Icon name="gear" />
          <Ruby text={say(COMMON.settings)} mode={mode} />
        </span>
      </button>

      {corner}

      {/* 名札：名前と弱点（分からなければ「？」。色だけにしない） */}
      <div className="plate">
        <span className="plate-name">
          <Ruby text={view.monster.name} mode={mode} />
        </span>
        <span className={`plate-wk ${weaknessGlow ? 'q-glow' : ''}`}>
          <Ruby text={say(BATTLE.weakness)} mode={mode} />
          {weakness === null ? (
            <b>?</b>
          ) : (
            <>
              <b className="known">
                <GenreIcon genre={weakness} />
              </b>
              <span className="sr-only">{toPlainText(say(GENRE_TEXT[weakness].name))}</span>
            </>
          )}
        </span>
        {view.tutorialLeft === null ? (
          <span className="plate-wk plate-fav">
            <Ruby text={say(BATTLE.favorite)} mode={mode} />
            {favorite === null ? (
              <b>?</b>
            ) : (
              <>
                <b className="known">
                  <GenreIcon genre={favorite} />
                </b>
                <span className="sr-only">{toPlainText(say(GENRE_TEXT[favorite].name))}</span>
              </>
            )}
          </span>
        ) : null}
      </div>

      {view.tutorialLeft === null ? (
        <div className={gauge ? 'ehp boss-hp' : 'ehp'}>
          {gauge && meter ? (
            <>
              <div className="boss-meter" aria-hidden="true">
                <Bar
                  value={gauge.value}
                  max={view.enemyMaxHp}
                  tone="enemy"
                  lag
                  danger={gauge.danger}
                />
                <b>{gauge.percent}%</b>
              </div>
              <div
                className="break-line"
                aria-live="polite"
                data-ready={charge === meter.limit}
                data-flash={!!gauge.breaking}
              >
                {charge === meter.limit ? (
                  <Ruby text={say(BATTLE.breakReady, { rate: meter.multiplier })} mode={mode} />
                ) : (
                  <>
                    <span aria-hidden="true">{say(BATTLE.breakLabel)}</span>
                    <meter
                      className="sr-only"
                      aria-label={say(BATTLE.breakLabel)}
                      min={0}
                      max={meter.limit}
                      value={charge}
                    />
                    <span className="break-ticks" aria-hidden="true">
                      {Array.from({ length: meter.limit }, (_, i) => i + 1).map((n) => (
                        <i key={n} data-filled={n <= charge} />
                      ))}
                    </span>
                  </>
                )}
              </div>
            </>
          ) : (
            <Bar value={enemyHp} max={view.enemyMaxHp} tone="enemy" lag />
          )}
          <span className="sr-only">
            HP {gauge?.value ?? enemyHp} / {view.enemyMaxHp}
          </span>
        </div>
      ) : (
        // 知恵比べ（M19 の D9）：HP のバーの代わりに「あと ○問」の印（〇〇〇。残りは白、取った分は金）
        <div
          className="ehp ehp-quiz"
          role="img"
          aria-label={toPlainText(say(BATTLE.tutorialLeft, { n: enemyHp }))}
        >
          {Array.from({ length: view.enemyMaxHp }, (_, i) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: 印の位置そのものが識別子
              key={i}
              className={i < view.enemyMaxHp - enemyHp ? 'done' : ''}
            />
          ))}
          <small>
            <Ruby text={say(BATTLE.tutorialLeft, { n: enemyHp })} mode={mode} />
          </small>
        </div>
      )}

      {/* 進み具合：倒したザコは金、今の位置は白、最後に王冠（ボス）か旗（ステージクリア）。案内が出ている間は案内に場所を譲る */}
      {tip !== null ? null : <ProgressPips view={view} />}

      <div
        ref={stageRef}
        data-footing={enemyFooting(view.monster.baseId, room === null ? backdrop : undefined)}
        className={`mon-stage ${heavyHit ? 'mon-heavy-hit' : ''} ${isBoss ? 'mon-stage-boss' : ''} ${look.join === 'joining' ? 'mon-join' : ''} ${look.join === 'gone' ? 'mon-gone' : ''}`}
        style={isBoss ? bossFraming(view.monster.baseId) : undefined}
      >
        {isBoss && view.monster.baseId === 'maou' && enemyHp > 0 && <MaouAura />}
        <MonsterArt
          key={view.monster.baseId === 'maou' && look.pose === 'lunge' ? 'idle' : look.key}
          placement="battle"
          glimmer={view.rare && !beatenNow}
          art={view.monster.art}
          catalog={catalog}
          label={toPlainText(view.monster.name)}
          pose={look.pose}
          still={look.still}
        />
        <MonsterFx
          cue={cue}
          cueIndex={cueIndex}
          beaten={beatenNow}
          final={isBoss && (cue?.attack?.hits.at(-1)?.enemyHp ?? enemyHp) === 0}
          mode={mode}
        />
      </div>

      {cue?.ally && cueStartedAt !== null && (
        <AllyEffect
          key={cueStartedAt}
          name={cue.ally.name}
          startedAt={cueStartedAt}
          durationMs={cue.ally.durationMs}
          casterIndex={cue.members.findIndex((m) => m.id === cue.ally?.caster)}
          partySize={cue.members.length}
          spellBoost={cue.ally.spellBoost}
          recipientIndices={cue.ally.recipientIndices}
          genre={genre && toPlainText(say(GENRE_TEXT[genre].short ?? GENRE_TEXT[genre].name))}
          surprise={cue.ally.surprise}
        />
      )}

      {(cue?.kind === 'enemyCharge' || cue?.kind === 'sweepWarning') && (
        <EnemyAttack
          key={cueIndex}
          baseId={view.monster.baseId}
          timeScale={cue.enemyScale ?? 1}
          warning={cue.kind}
        />
      )}
      {strike && (
        <EnemyAttack
          key={cueIndex}
          baseId={view.monster.baseId}
          timeScale={cue?.enemyScale ?? 1}
          {...strike}
        />
      )}

      {tip !== null ? (
        <div className="scene-tip" ref={tipRef}>
          <div className={`qtip ruby-lines ${tip.danger ? 'qtip-danger' : ''}`} role="status">
            <Ruby text={tip.text} mode={mode} />
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** 進み具合の丸：倒したザコは金、今の位置は白、最後に王冠（ボス）か旗（ステージクリア） */
function ProgressPips({
  view,
  className = '',
}: {
  readonly view: BattleView
  readonly className?: string
}) {
  const stages = view.progress.stages
  return (
    <div
      className={`prog ${className}`}
      role="img"
      aria-label={`${view.progress.defeated}/${stages} ${toPlainText(say(view.progress.lastStage ? OUTCOME.boss : STAGE.clearMark))}`}
    >
      {Array.from({ length: stages }, (_, i) => (
        <i
          // biome-ignore lint/suspicious/noArrayIndexKey: ステージの位置そのものが識別子
          key={i}
          className={
            i < view.progress.defeated
              ? 'done'
              : i === view.progress.defeated && !view.battle.isBoss
                ? 'now'
                : ''
          }
        />
      ))}
      {view.progress.lastStage ? <Icon name="crown" /> : <Icon name="flag" />}
    </div>
  )
}
