// 勝利・ステージクリア・エリアクリア・敗北の画面で共通の部品（M15 の D8。プロの UI/UX デザイナーとして作り直した）。
// どの画面も同じ骨組み：見出しの帯（印の札）→ 主役 → ごほうびの窓1つ → ボタン。
// ごほうびの窓の行は、どれも同じ「印・見出し・添え書き」の形（GainRow）にそろえる：
//   経験値・レベル（最大HP・MP の増え）→ 覚えた呪文（小さな札）→ 次のレベルまで（バー）→ 記録の3枠 → ミッション。
// 行は 0.3 秒ずつ順に出す（.clr-gain の --d。reduced-motion では一度に）。育ったことは負けても消さない（M9 の D11）。

import type { CSSProperties, ReactNode } from 'react'
import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import type { OutcomeView } from '../view/outcomeView.ts'
import { Icon, type IconName } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'
import { SpellCard } from './SpellCard.tsx'
import { Window } from './Window.tsx'

/** 行の出る順（0 から） */
export const rowDelay = (d: number) => ({ '--d': d }) as CSSProperties

/** 見出しの帯：大きな見出しと、印の札（はじめて・ノーダメージ）と、添え書き */
export function RewardHead({
  title,
  badges = [],
  sub,
  mode,
}: {
  readonly title: string
  readonly badges?: readonly string[]
  readonly sub?: ReactNode
  readonly mode: DisplayMode
}) {
  return (
    <header className="clr-head">
      <h1 className="over-title ruby-lines">
        <Ruby text={title} mode={mode} />
      </h1>
      {badges.length > 0 ? (
        <p className="clr-badges">
          {badges.map((text) => (
            <span key={text} className="chip chip-praise">
              <Ruby text={text} mode={mode} />
            </span>
          ))}
        </p>
      ) : null}
      {sub === undefined ? null : <div className="over-sub ruby-lines">{sub}</div>}
    </header>
  )
}

/** はじめて・ノーダメージ の印の札 */
export function clearBadges(view: OutcomeView): string[] {
  const cleared = view.cleared
  return [
    view.rare ? say(OUTCOME.rareBadge) : null,
    cleared?.firstClear ? say(OUTCOME.firstClear) : null,
    cleared?.noDamage ? say(OUTCOME.recordNoDamage) : null,
  ].filter((text): text is string => text !== null)
}

/** ごほうびの1行：左に印（Lv・アイコン）、右に見出しと添え書き */
export function GainRow({
  mark,
  tone,
  title,
  sub,
  d,
}: {
  readonly mark: ReactNode
  readonly tone: 'lv' | 'spell' | 'exp'
  readonly title: ReactNode
  readonly sub?: ReactNode
  readonly d: number
}) {
  return (
    <div className={`clr-gain clr-gain-${tone}`} style={rowDelay(d)}>
      <span className="clr-mark">{mark}</span>
      <span className="clr-gain-body">
        <b className="ruby-lines">{title}</b>
        {sub === undefined ? null : <span className="ruby-lines">{sub}</span>}
      </span>
    </div>
  )
}

/** 次のレベルまで：数と、今のレベルの中の進みのバー（育つ実感を目に見える形に。M15 の D8） */
export function NextLevelBar({
  view,
  mode,
  d,
}: {
  readonly view: OutcomeView
  readonly mode: DisplayMode
  readonly d: number
}) {
  const progress = view.levelProgress
  return (
    <div className="nlv" style={rowDelay(d)}>
      <span className="nlv-label ruby-lines">
        <Ruby
          text={
            view.toNextLevel === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: view.toNextLevel })
          }
          mode={mode}
        />
      </span>
      {progress === null ? null : (
        <span
          className="nlv-bar"
          role="img"
          aria-label={`${Math.round(progress * 100)}%`}
          style={{ '--p': progress } as CSSProperties}
        >
          <i />
        </span>
      )}
    </div>
  )
}

/**
 * 育ったことの行（経験値・レベル → 覚えた呪文（小さな札）→ 次のレベルまで）。返すのは行と、次の行の順。
 * exp は画面ごとに渡す（ステージクリアはステージの合計）。spells が false なら呪文の行を出さない（主役に出す画面）
 */
export function growthRows(
  view: OutcomeView,
  mode: DisplayMode,
  options: {
    readonly exp: number
    readonly spells: boolean
    readonly mpCost: (spell: OutcomeView['spellsLearned'][number]) => number
  },
  start = 0,
): { rows: ReactNode; next: number } {
  let d = start
  const level =
    view.levelUp !== null ? (
      <GainRow
        key="lv"
        tone="lv"
        d={d++}
        mark={
          <>
            <small>Lv</small>
            {view.levelUp.to}
          </>
        }
        title={<Ruby text={say(OUTCOME.levelUpShort)} mode={mode} />}
        sub={
          <>
            <Ruby text={say(OUTCOME.exp, { exp: options.exp })} mode={mode} />
            {'　'}
            <Ruby
              text={say(OUTCOME.growth, { hp: view.levelUp.maxHpGain, mp: view.levelUp.maxMpGain })}
              mode={mode}
            />
          </>
        }
      />
    ) : options.exp > 0 ? (
      <GainRow
        key="exp"
        tone="exp"
        d={d++}
        mark={<Icon name="star" />}
        title={<Ruby text={say(OUTCOME.exp, { exp: options.exp })} mode={mode} />}
      />
    ) : null
  const spells =
    options.spells && view.spellsLearned.length > 0 ? (
      <div
        key="spells"
        className={view.spellsLearned.length > 1 ? 'clr-spells clr-spells-multi' : 'clr-spells'}
        style={rowDelay(d++)}
      >
        {view.spellsLearned.map((spell) => (
          <SpellCard
            key={spell}
            spell={spell}
            mpCost={options.mpCost(spell)}
            mode={mode}
            size="small"
          />
        ))}
      </div>
    ) : null
  const next = <NextLevelBar key="next" view={view} mode={mode} d={d++} />
  return {
    rows: (
      <>
        {level}
        {spells}
        {next}
      </>
    ),
    next: d,
  }
}

/** ごほうびの窓（1つだけ） */
export function RewardCard({ children }: { readonly children: ReactNode }) {
  return <Window className="reward clr-card">{children}</Window>
}

/** 記録の枠。しんきろく なら札を付けて光らせる */
export function RecordTile({
  icon,
  value,
  label,
  isNew,
  mode,
}: {
  readonly icon: IconName
  readonly value: ReactNode
  readonly label: string
  readonly isNew: boolean
  readonly mode: DisplayMode
}) {
  return (
    <div className={isNew ? 'rgrid-new' : ''}>
      {/* しんきろく の札は、印の代わりに枠の中に置く（枠の上にはみ出すと、スマホで線と重なって見えた） */}
      {isNew ? (
        <em className="clr-new">
          <Ruby text={say(OUTCOME.newRecord)} mode={mode} />
        </em>
      ) : (
        <Icon name={icon} />
      )}
      <b>{value}</b>
      <span>
        <Ruby text={label} mode={mode} />
      </span>
    </div>
  )
}

/** 倒した数のメダル（ステージクリア・ザコに負けたときの主役）。total のうち count を金に */
export function DefeatedMedals({
  count,
  total,
  caption,
  mode,
}: {
  readonly count: number
  readonly total: number
  readonly caption: string
  readonly mode: DisplayMode
}) {
  return (
    <figure className="clr-hero clr-hero-medals">
      <span className="clr-medals" role="img" aria-label={`${count}/${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <i
            // biome-ignore lint/suspicious/noArrayIndexKey: メダルの並びは固定
            key={i}
            className={i < count ? 'on' : ''}
            style={{ '--i': i } as CSSProperties}
          >
            <Icon name="star" />
          </i>
        ))}
      </span>
      <figcaption className="over-head ruby-lines">
        <Ruby text={caption} mode={mode} />
      </figcaption>
    </figure>
  )
}

/** ボスに負けたときの主役：「ここまで 削った！」と、削った割合のバー */
export function DealtBar({
  ratio,
  caption,
  sub,
  mode,
}: {
  readonly ratio: number
  readonly caption: string
  readonly sub: string
  readonly mode: DisplayMode
}) {
  return (
    <figure className="clr-hero clr-hero-dealt">
      <figcaption className="over-head ruby-lines">
        <Ruby text={caption} mode={mode} />
      </figcaption>
      <span
        className="dealt-bar"
        role="img"
        aria-label={`${Math.round(ratio * 100)}%`}
        style={{ '--p': ratio } as CSSProperties}
      >
        <i />
      </span>
      <span className="dealt-sub ruby-lines">
        <Ruby text={sub} mode={mode} />
      </span>
    </figure>
  )
}
