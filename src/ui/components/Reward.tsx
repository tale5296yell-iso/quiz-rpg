// 勝利・ステージクリア・エリアクリア・敗北の画面で共通の部品（M15 の D8。プロの UI/UX デザイナーとして作り直した）。
// どの画面も同じ骨組み：見出しの帯（印の札）→ 主役 → ごほうびの窓1つ → ボタン。
// ごほうびの窓の行は、どれも同じ「印・見出し・添え書き」の形（GainRow）にそろえる：
//   経験値 → 仲間ごとのレベル（最大HP の増え・進化）→ 仲間に なった → 覚えたスキル（小さな札）→
//   仲間ごとの次のレベルまで（バー）→ 記録の3枠 → ミッション（M19 の D12）。
// 行は 0.3 秒ずつ順に出す（.clr-gain の --d。reduced-motion では一度に）。育ったことは負けても消さない（M9 の D11）。

import type { CSSProperties, ReactNode } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { ArtCatalog, Monster } from '../../data/schema.ts'
import type { DisplayMode } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { COMPANION_SKILL_TEXT, companionSkillName } from '../../text/names.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { OUTCOME, TRAINING, WHISTLE } from '../../text/screens.ts'
import { type OutcomeView, type PartyColumn, partyColumns } from '../view/outcomeView.ts'
import { AttackGrowth } from './AttackGrowth.tsx'
import { Icon } from './Icon.tsx'
import { MonsterFace } from './MonsterFace.tsx'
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
  face = false,
}: {
  readonly mark: ReactNode
  readonly tone: 'lv' | 'spell' | 'exp'
  /** 印が仲間の顔（レベルアップの行） */
  readonly face?: boolean
  readonly title: ReactNode
  readonly sub?: ReactNode
  readonly d: number
}) {
  return (
    <div className={`clr-gain clr-gain-${tone}`} style={rowDelay(d)}>
      <span className={`clr-mark ${face ? 'clr-mark-face' : ''}`}>{mark}</span>
      <span className="clr-gain-body">
        <b className="ruby-lines">{title}</b>
        {sub === undefined ? null : <span className="ruby-lines">{sub}</span>}
      </span>
    </div>
  )
}

/** 次のレベルまで：仲間ごとの数と、今のレベルの中の進みのバー（育つ実感を目に見える形に。M15 の D8） */
type Member = OutcomeView['members'][number]

/** 次のレベルまでの一言（短い形は「あと N」） */
function nextRest(member: Member, short: boolean): string {
  return member.toNext === null
    ? say(short ? OUTCOME.maxLevelShort : OUTCOME.maxLevel)
    : say(short ? OUTCOME.nextLevelShort : OUTCOME.nextLevel, { exp: member.toNext })
}

/** 今のレベルの中の進みのバー */
function LevelBar({ progress }: { readonly progress: number }) {
  return (
    <span
      className="nlv-bar"
      role="img"
      aria-label={`${Math.round(progress * 100)}%`}
      style={{ '--p': progress } as CSSProperties}
    >
      <i />
    </span>
  )
}

export function NextLevelBar({
  member,
  mode,
  d,
  compact = false,
}: {
  readonly member: OutcomeView['members'][number]
  readonly mode: DisplayMode
  readonly d: number
  /** 横に並べる短い形（名前の下に棒、その下に「あと N」） */
  readonly compact?: boolean
}) {
  const progress = member.progress
  const rest = nextRest(member, compact)
  return (
    <div className={compact ? 'nlv nlv-compact' : 'nlv'} style={compact ? undefined : rowDelay(d)}>
      <span className="nlv-label ruby-lines">
        <b className="nlv-name">
          <Ruby text={member.monster.name} mode={mode} />
        </b>
        {compact ? null : (
          <>
            {' '}
            <Ruby text={rest} mode={mode} />
          </>
        )}
      </span>
      {progress === null ? null : <LevelBar progress={progress} />}
      {compact ? (
        <span className="nlv-rest ruby-lines">
          <Ruby text={rest} mode={mode} />
        </span>
      ) : null}
    </div>
  )
}

/**
 * 育ったことの行（経験値 → 仲間ごとのレベル → 仲間に なった → 覚えたスキル（小さな札）→ 次のレベルまで）。返すのは行と、次の行の順。
 * exp は画面ごとに渡す（ステージクリアはステージの合計）。spells が false なら呪文の行を出さない（主役に出す画面）
 */
export function growthRows(
  view: OutcomeView,
  mode: DisplayMode,
  options: {
    readonly exp: number
    readonly expText?: string
    readonly spells: boolean
    readonly cooldown: (spell: OutcomeView['spellsLearned'][number]) => number
    /** 仲間の絵（レベルアップの行に顔を出す） */
    readonly catalog: ArtCatalog
    /** このステージで もらった ほしのかけら（0 なら行を出さない。M20 の D2） */
    readonly shards?: number
    /** もらった 金の はね（0 なら出さない。かけらと同じ段。M21 の D4） */
    readonly feathers?: number
    /** ステージクリア：経験値と かけらを1段に、レベルアップと次のレベルまでを「仲間の列」1つに（1画面に収める。いその指摘 2026-12-12） */
    readonly stage?: boolean
  },
  start = 0,
): { rows: ReactNode; next: number; gains: ReactNode; extras: ReactNode } {
  let d = start
  const expRow =
    options.exp > 0 ? (
      <GainRow
        key="exp"
        tone="exp"
        d={d++}
        mark={<Icon name="star" />}
        title={
          <Ruby
            text={options.expText ?? view.expText ?? say(OUTCOME.exp, { exp: options.exp })}
            mode={mode}
          />
        }
      />
    ) : null
  const shards = options.shards ?? 0
  const feathers = options.feathers ?? 0
  // ステージクリアは、経験値・かけら・はねの3つを1段に収めるため、短い名前にする（M21 の D4）
  const short = options.stage === true && feathers > 0
  const shardsRow =
    shards > 0 ? (
      <GainRow
        key="shards"
        tone="exp"
        d={d++}
        mark={<Icon name="shard" />}
        title={
          <Ruby
            text={say(short ? WHISTLE.shardsShort : WHISTLE.shardsGained, { n: shards })}
            mode={mode}
          />
        }
      />
    ) : null
  const feathersRow =
    feathers > 0 ? (
      <GainRow
        key="feathers"
        tone="exp"
        d={d++}
        mark={<Icon name="feather" />}
        title={
          <Ruby
            text={say(short ? TRAINING.gainedShort : TRAINING.gained, { n: feathers })}
            mode={mode}
          />
        }
      />
    ) : null
  const columns = options.stage === true ? partyColumns(view) : null
  const gains =
    options.stage === true && (expRow !== null || shardsRow !== null || feathersRow !== null) ? (
      <div
        key="gains"
        className={`clr-gain-pair ${short ? 'clr-gain-three' : ''}`}
        style={rowDelay(start)}
      >
        {expRow}
        {shardsRow}
        {feathersRow}
      </div>
    ) : (
      <>
        {expRow}
        {shardsRow}
        {feathersRow}
      </>
    )
  // 2匹以上が上がり、つれている全員が上がったら、次のレベルまでのバーも顔の下にまとめる（同じ顔ぶれを2段に並べない。
  // クリアの画面を1画面に収める。いその指摘 2026-12-11）
  const merged =
    view.levelUps.length >= 2 &&
    view.members.length === view.levelUps.length &&
    view.members.every((m) => view.levelUps.some((u) => u.id === m.id))
  const levels =
    columns !== null ? (
      <PartyStrip key="party" columns={columns} mode={mode} catalog={options.catalog} d={d++} />
    ) : view.levelUps.length >= 2 ? (
      <LevelUpMany
        key="lv-many"
        ups={view.levelUps}
        members={merged ? view.members : []}
        mode={mode}
        catalog={options.catalog}
        d={d++}
      />
    ) : (
      view.levelUps.map((u) => (
        <GainRow
          key={`lv-${u.id}`}
          tone="lv"
          face={u.monster !== null}
          d={d++}
          mark={
            u.monster === null ? (
              <>
                <small>Lv</small>
                {u.to}
              </>
            ) : (
              // レベルが上がった子の顔と、新しい Lv の札（いその要望）
              <>
                <MonsterFace
                  art={u.monster.art}
                  catalog={options.catalog}
                  label={toPlainText(u.monster.name)}
                  className="face-art face-emoji"
                />
                <b className="clr-face-lv">Lv{u.to}</b>
              </>
            )
          }
          title={
            <Ruby text={say(OUTCOME.memberLevelUp, { monster: u.name, level: u.to })} mode={mode} />
          }
          sub={
            <>
              <Ruby text={say(OUTCOME.growth, { hp: u.maxHpGain })} mode={mode} />
              <AttackGrowth attack={u.attack} mode={mode} />
              {u.evolved ? (
                <EvolvedLines
                  monster={u.monster}
                  tier={u.tier}
                  mode={mode}
                  artName={u.artName}
                  growthNote={u.growthNote}
                />
              ) : null}
            </>
          }
        />
      ))
    )
  const joined =
    view.joined !== null ? (
      <GainRow
        key="joined"
        tone="spell"
        d={d++}
        mark={<Icon name="star" />}
        title={<Ruby text={say(BATTLE.joined, { monster: view.joined.name })} mode={mode} />}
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
            cooldown={options.cooldown(spell)}
            mode={mode}
            size="small"
          />
        ))}
      </div>
    ) : null
  // 2匹以上なら、名前・棒・「あと N」を横に並べた1段にする（クリアの画面がはみ出さないように。いその指摘）
  const next =
    columns !== null || merged ? null : view.members.length >= 2 ? (
      <div key="next-many" className="nlv-many" style={rowDelay(d++)}>
        {view.members.map((m) => (
          <NextLevelBar key={`next-${m.id}`} member={m} mode={mode} d={0} compact />
        ))}
      </div>
    ) : (
      view.members.map((m) => <NextLevelBar key={`next-${m.id}`} member={m} mode={mode} d={d++} />)
    )
  return {
    gains,
    extras: (
      <>
        {joined}
        {spells}
      </>
    ),
    rows: (
      <>
        {gains}
        {levels}
        {joined}
        {spells}
        {next}
      </>
    ),
    next: d,
  }
}

/** ごほうびの窓（1つだけ） */
/** 窓ぜんたいを押して次へ進む（クリアの画面。ボタンの段をなくした。いその指摘 2026-12-11） */
export type CardNext = { readonly label: ReactNode; readonly onNext: () => void }

export function RewardCard({
  children,
  next = null,
}: {
  readonly children: ReactNode
  readonly next?: CardNext | null
}) {
  return (
    <Window className={`reward clr-card ${next === null ? '' : 'clr-card-next'}`}>
      {children}
      {next === null ? null : (
        // 窓ぜんたいを覆う透明なボタン（戦闘の窓の［次へ ▼］と同じ作り。battle.css の .msg-next）
        <button type="button" className="msg-next clr-next" onClick={next.onNext}>
          <span className="msg-next-label">
            {next.label}
            <i className="msg-next-arrow" aria-hidden="true">
              ▼
            </i>
          </span>
        </button>
      )}
    </Window>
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

/**
 * 2匹以上のレベルアップを1行に：見出し「レベル アップ！」の下に、上がった子の顔（Lv の札）・名前・増えた最大HP を横に並べる
 * （1匹ずつの行だと、クリアの画面がはみ出してボタンが隠れる。いその指摘）
 */
/** 仲間の列（ステージクリア）：顔と Lv・名前・（上がった子は 最大HP +N）・バー・あと N（UI レビュー 2026-12-12） */
function PartyStrip({
  columns,
  mode,
  catalog,
  d,
}: {
  readonly columns: readonly PartyColumn[]
  readonly mode: DisplayMode
  readonly catalog: ArtCatalog
  readonly d: number
}) {
  return (
    <div className="clr-gain clr-gain-lv clr-party" style={rowDelay(d)}>
      <b className="clr-lvmany-title ruby-lines">
        <Ruby text={say(OUTCOME.levelUpMany)} mode={mode} />
      </b>
      <ul className="clr-party-list">
        {columns.map(({ member, up }) => (
          <li
            key={member.id}
            className={up === null ? 'clr-party-item' : 'clr-party-item clr-party-up'}
          >
            <span className="clr-mark clr-mark-face">
              <MonsterFace
                art={member.monster.art}
                catalog={catalog}
                label={toPlainText(member.monster.name)}
                className="face-art face-emoji"
              />
              <b className="clr-face-lv">Lv{member.level}</b>
            </span>
            <span className="clr-lvmany-name ruby-lines">
              <Ruby text={member.monster.name} mode={mode} />
            </span>
            {up === null ? null : (
              <span className="clr-party-gain ruby-lines">
                <Ruby
                  text={say(up.evolved ? OUTCOME.evolvedShort : OUTCOME.growth, {
                    hp: up.maxHpGain,
                  })}
                  mode={mode}
                />
              </span>
            )}
            {up === null ? null : <AttackGrowth attack={up.attack} mode={mode} compact />}
            {member.progress === null ? null : <LevelBar progress={member.progress} />}
            <span className="nlv-rest ruby-lines">
              <Ruby text={nextRest(member, true)} mode={mode} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function LevelUpMany({
  ups,
  members,
  mode,
  catalog,
  d,
}: {
  readonly ups: OutcomeView['levelUps']
  /** 顔の下に次のレベルまでを出す仲間（空なら出さない） */
  readonly members: OutcomeView['members']
  readonly mode: DisplayMode
  readonly catalog: ArtCatalog
  readonly d: number
}) {
  return (
    <div
      className={`clr-gain clr-gain-lv clr-lvmany ${members.length > 0 ? 'clr-lvmany-merged' : ''}`}
      style={rowDelay(d)}
    >
      <b className="clr-lvmany-title ruby-lines">
        <Ruby text={say(OUTCOME.levelUpMany)} mode={mode} />
      </b>
      <ul className="clr-lvmany-list">
        {ups.map((u) => {
          const member = members.find((m) => m.id === u.id)
          return (
            <li key={u.id} className="clr-lvmany-item">
              <span className="clr-mark clr-mark-face">
                {u.monster === null ? null : (
                  <MonsterFace
                    art={u.monster.art}
                    catalog={catalog}
                    label={toPlainText(u.monster.name)}
                    className="face-art face-emoji"
                  />
                )}
                <b className="clr-face-lv">Lv{u.to}</b>
              </span>
              <span className="clr-lvmany-name ruby-lines">
                <Ruby text={u.name} mode={mode} />
              </span>
              <span className="clr-lvmany-sub ruby-lines">
                <Ruby
                  text={say(u.evolved ? OUTCOME.evolvedShort : OUTCOME.growth, { hp: u.maxHpGain })}
                  mode={mode}
                />
              </span>
              <AttackGrowth attack={u.attack} mode={mode} compact />
              {member === undefined ? null : (
                // 次のレベルまで（全員が上がったときだけ、ここにまとめる）
                <span className="clr-lvmany-next">
                  {member.progress === null ? null : <LevelBar progress={member.progress} />}
                  <span className="nlv-rest ruby-lines">
                    <Ruby text={nextRest(member, true)} mode={mode} />
                  </span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** スキルが進化した行（M20 の K9）：新しい名前。ぬしの技は「早く 使える ように なった」も */
export function EvolvedLines({
  artName,
  growthNote,
  monster,
  tier,
  mode,
}: {
  readonly monster: Monster | null
  /** スキルの段（名前に数が入っている型の、進化した名前を選ぶ。M24 の D3） */
  readonly tier: number
  readonly artName: string | null
  readonly growthNote?: string | undefined
  readonly mode: DisplayMode
}) {
  if (monster === null)
    return (
      <>
        {'　'}
        <Ruby text={say(OUTCOME.evolved)} mode={mode} />
      </>
    )
  if (artName !== null)
    return (
      <span className="clr-evolved ruby-lines">
        <Ruby text={say(SKILL_BATTLE.skilledUp, { newSkill: artName })} mode={mode} />
        {growthNote && (
          <>
            <br />
            <Ruby text={growthNote} mode={mode} />
          </>
        )}
      </span>
    )
  const text = COMPANION_SKILL_TEXT[monster.skill]
  return (
    <span className="clr-evolved ruby-lines">
      <Ruby
        text={say(OUTCOME.evolvedTo, {
          newSkill: say(companionSkillName(monster.skill, true, tier)),
        })}
        mode={mode}
      />
      {text.faster === true ? (
        <>
          <br />
          <Ruby text={say(OUTCOME.evolvedFaster)} mode={mode} />
        </>
      ) : null}
    </span>
  )
}
