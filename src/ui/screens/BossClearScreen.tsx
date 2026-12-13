// ぬしに勝ったときのクリアの画面（M20。いその指摘 2026-12-12「情報量が多い」で、1枚から作り直した）。
// 流れは view/bossClearView.ts、経緯は docs/plans/M20-boss-clear-redesign.md。
// 枚の進みは、この画面の中の表示の状態だけ（保存も run も変えない）。［次へ］の行動（next）は最後の枚でだけ送る。

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { RecordField } from '../../data/saveSchema.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME, STAGE, TRAINING, WHISTLE } from '../../text/screens.ts'
import { Icon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { clearBadges, EvolvedLines, RewardCard } from '../components/Reward.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SPELL_ICON } from '../components/SpellCard.tsx'
import { INPUT_GUARD_MS } from '../effects/playback.ts'
import { useInputGuard } from '../effects/useInputGuard.ts'
import { useReducedMotion } from '../effects/useReducedMotion.ts'
import { clearPages, clearRecords, clearTiming, progressBefore } from '../view/bossClearView.ts'
import type { OutcomeView } from '../view/outcomeView.ts'
import { missionsAfterClear } from '../view/stageView.ts'
import { STAR_DROPS, starGain } from '../view/whistleView.ts'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'
import { Crown, missionText } from './stage/Missions.tsx'

type Props = PlayProps & { readonly view: OutcomeView }

/** 出る時刻（秒） */
const at = (seconds: number) => ({ '--at': `${seconds}s` }) as CSSProperties

export function BossClearScreen(props: Props) {
  const { save, ctx, dispatch, guard, view, story } = props
  const mode = save.profile.display
  const reduced = useReducedMotion()
  const storyPages = story?.afterBoss(view.area, view.monster, mode, ctx.content.art) ?? []
  const pages = clearPages(view, storyPages.length)
  const star = story === null ? null : starGain(save, view.stageShards, ctx)
  const [index, setIndex] = useState(0)
  const [skipped, setSkipped] = useState(false)
  const page = pages[index] ?? 'again'
  const last = index >= pages.length - 1

  const crowns = (missionsAfterClear(save, ctx) ?? []).filter((m) => m.isNew)
  const records = clearRecords(view)
  const extras = view.levelUps.length > 0 || records.length > 0 || crowns.length > 0
  const timing = clearTiming(page, extras, reduced)

  // 枚が変わった直後の連打を捨てる（App の guard は、場面が変わったときしか止めない）
  const pageGuard = useInputGuard(
    `${index}:${skipped}`,
    false,
    skipped ? INPUT_GUARD_MS : timing.guardMs,
  )
  const shownAt = useRef(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: 枚が変わるたびに時刻を取り直す
  useEffect(() => {
    shownAt.current = performance.now()
  }, [index])
  const onNext = pageGuard(
    guard(() => {
      // もらった物が出そろう前に押したら、進まずに全部出す（早押しでも、そろった形を必ず一度見せる）
      if (!skipped && performance.now() - shownAt.current < timing.revealMs) {
        setSkipped(true)
        return
      }
      if (last) {
        sendGame(dispatch, save, [{ type: 'next' }])
        return
      }
      setSkipped(false)
      setIndex(index + 1)
    }),
    { silent: true },
  )

  const nextLabel = <Ruby text={say(last ? OUTCOME.toMap : COMMON.next)} mode={mode} />
  const badges = clearBadges(view)
  const title = (
    <h1
      className="bc-title"
      aria-label={toPlainText(say(OUTCOME.areaCleared, { area: view.area.name }))}
    >
      <span className="bc-area">
        <Ruby text={view.area.name} mode={mode} />
      </span>
      <span className="bc-clear">
        <Ruby text={say(OUTCOME.clearWord)} mode={mode} />
      </span>
    </h1>
  )
  const badgeRow =
    badges.length === 0 ? null : (
      <p className="bc-badges">
        {badges.map((text) => (
          <span key={text} className="bc-tag">
            <Ruby text={text} mode={mode} />
          </span>
        ))}
      </p>
    )
  const gains = (
    <RewardCard next={{ label: nextLabel, onNext }}>
      <Team {...props} />
      {view.stageShards > 0 ? (
        <Row icon={<Icon name="shard" />} delay={0.9} value={`+${view.stageShards}`}>
          <Ruby text={say(WHISTLE.shardsLabel)} mode={mode} />
          {story !== null && star !== null ? (
            <story.WhistleStar fill={star.to} from={star.from} drops={STAR_DROPS} />
          ) : null}
        </Row>
      ) : null}
      {view.feathers > 0 ? (
        <Row icon={<Icon name="feather" />} delay={0.95} value={`+${view.feathers}`}>
          <Ruby text={say(TRAINING.feathersLabel)} mode={mode} />
        </Row>
      ) : null}
      {records.map((field) => (
        <Row
          key={field}
          icon={<Icon name={field === 'bestCombo' ? 'combo' : 'flag'} />}
          delay={1}
          tag={<Ruby text={say(OUTCOME.newRecord)} mode={mode} />}
        >
          <Ruby text={recordText(field, view)} mode={mode} />
        </Row>
      ))}
      {crowns.map((m, i) => (
        <Row
          key={missionText(m.mission)}
          icon={<Crown done />}
          delay={1.1 + i * 0.1}
          tag={<Ruby text={say(STAGE.missionNew)} mode={mode} />}
        >
          <Ruby text={missionText(m.mission)} mode={mode} />
        </Row>
      ))}
    </RewardCard>
  )

  const body: Readonly<Record<typeof page, () => ReactNode>> = {
    win: () => (
      <>
        {title}
        {badgeRow}
        {/* ぬしは全身・ふつうの顔（やられた顔は構えたポーズと合わない）。仲間は、並べると浮くので出さない（いその決定 2026-12-12） */}
        <MonsterArt
          art={view.monster.art}
          catalog={ctx.content.art}
          label={toPlainText(view.monster.name)}
          className="bc-boss"
          emojiClassName="text-8xl"
        />
      </>
    ),
    gains: () => (
      <>
        <h1 className="bc-head">
          <Ruby text={say(OUTCOME.gainsHeading)} mode={mode} />
        </h1>
        {gains}
      </>
    ),
    story: () => storyPages[index - pages.indexOf('story')] ?? null,
    spell: () => (
      <>
        <h1 className="bc-head">
          <Ruby text={say(OUTCOME.newSpell)} mode={mode} />
        </h1>
        {view.spellsLearned.map((spell) => (
          <div key={spell} className="bc-spell">
            <span className="bc-spell-icon">
              <Icon name={SPELL_ICON[spell]} />
            </span>
            <b className="bc-spell-name">
              <Ruby text={say(SPELL_TEXT[spell].name)} mode={mode} />
            </b>
            <p className="bc-spell-note">
              <Ruby text={say(SPELL_TEXT[spell].learned)} mode={mode} />
            </p>
            <p className="bc-spell-when">
              <Ruby text={say(SPELL_TEXT[spell].when)} mode={mode} />
            </p>
          </div>
        ))}
      </>
    ),
    again: () => (
      <>
        <div className="bc-top">
          <span className="bc-face">
            <MonsterFace
              art={view.monster.art}
              catalog={ctx.content.art}
              label={toPlainText(view.monster.name)}
            />
          </span>
          <div className="bc-top-text">
            {title}
            {badgeRow}
          </div>
        </div>
        {gains}
      </>
    ),
  }
  const inCard = page === 'gains' || page === 'again'
  return (
    <OverScreen area={view.area} isBoss catalog={ctx.content.art} ray onTap={onNext}>
      <div
        // 物語の窓は、ぬしの顔を出したまま文だけを替える
        key={page}
        className={`bc bc-${page} ${skipped ? 'bc-skip' : ''}`}
        style={{ '--ready': `${timing.guardMs}ms` } as CSSProperties}
      >
        {body[page]()}
        {inCard ? null : (
          <button type="button" className="bc-next clr-next" onClick={onNext}>
            <span className="msg-next-label">
              {nextLabel}
              <i className="msg-next-arrow" aria-hidden="true">
                ▼
              </i>
            </span>
          </button>
        )}
      </div>
    </OverScreen>
  )
}

/** 新記録の行の文 */
function recordText(field: RecordField, view: OutcomeView): string {
  return field === 'bestCombo'
    ? say(OUTCOME.recordCombo, { n: view.cleared?.combo ?? 0 })
    : say(OUTCOME.recordFewest, { n: view.cleared?.questions ?? 0 })
}

/** もらった物の1行：印・名前・右に数か札 */
function Row({
  icon,
  delay,
  value,
  tag,
  children,
}: {
  readonly icon: ReactNode
  readonly delay: number
  readonly value?: string
  readonly tag?: ReactNode
  readonly children: ReactNode
}) {
  return (
    <div className="bc-row" style={at(delay)}>
      <span className="bc-row-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="bc-row-text">{children}</span>
      {value === undefined ? null : <b className="bc-row-value">{value}</b>}
      {tag === undefined ? null : <em className="bc-tag bc-tag-small">{tag}</em>}
    </div>
  )
}

/** 経験値と、育った仲間（1つのまとまり。上がった子だけ緑の枠で目立たせる） */
function Team({ save, ctx, view }: Props) {
  const mode = save.profile.display
  const evolved = view.levelUps.filter((u) => u.evolved)
  return (
    <section className="bc-team">
      {view.exp > 0 ? (
        <h2 className="bc-exp">
          <Icon name="star" />
          <Ruby text={say(OUTCOME.exp, { exp: view.exp })} mode={mode} />
        </h2>
      ) : null}
      <ul className="bc-members">
        {view.members.map((m) => {
          const up = view.levelUps.find((u) => u.id === m.id)
          return (
            <li key={m.id} className={up === undefined ? 'bc-member' : 'bc-member bc-member-up'}>
              <span className="bc-member-face">
                <MonsterFace
                  art={m.monster.art}
                  catalog={ctx.content.art}
                  label={toPlainText(m.monster.name)}
                />
              </span>
              <b className="bc-lv">{say(BATTLE.level, { n: m.level })}</b>
              <span className="bc-name">
                <Ruby text={m.monster.name} mode={mode} />
              </span>
              {m.progress === null ? (
                <small className="bc-grow">
                  <Ruby text={say(OUTCOME.maxLevelShort)} mode={mode} />
                </small>
              ) : (
                <span
                  className="bc-bar"
                  role="img"
                  aria-label={`${Math.round(m.progress * 100)}%`}
                  style={
                    {
                      '--from': progressBefore(save, m.id, view, ctx),
                      '--to': m.progress,
                    } as CSSProperties
                  }
                >
                  <i />
                </span>
              )}
              {up === undefined ? null : (
                <small className="bc-grow bc-grow-up">
                  <Ruby text={say(OUTCOME.levelUpMany)} mode={mode} />
                  <br />
                  <Ruby text={say(OUTCOME.growth, { hp: up.maxHpGain })} mode={mode} />
                </small>
              )}
            </li>
          )
        })}
      </ul>
      {evolved.map((u) => (
        <p key={u.id} className="bc-evolved">
          <Ruby text={u.name} mode={mode} />
          <EvolvedLines monster={u.monster} mode={mode} />
        </p>
      ))}
    </section>
  )
}
