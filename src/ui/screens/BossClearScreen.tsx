// ぬしに勝ったときのクリアの画面（M20。いその指摘 2026-12-12「情報量が多い」で、1枚から作り直した）。
// 流れは view/bossClearView.ts、経緯は docs/plans/M20-boss-clear-redesign.md。
// 枚の進みは、この画面の中の表示の状態だけ（保存も run も変えない）。［次へ］の行動（next）は最後の枚でだけ送る。

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { RecordField } from '../../data/saveSchema.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME } from '../../text/screens.ts'
import { Icon } from '../components/Icon.tsx'
import { growthRows } from '../components/Reward.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SPELL_ICON } from '../components/SpellCard.tsx'
import { INPUT_GUARD_MS } from '../effects/playback.ts'
import { useInputGuard } from '../effects/useInputGuard.ts'
import { useReducedMotion } from '../effects/useReducedMotion.ts'
import { playSfx } from '../sound/player.ts'
import {
  clearPages,
  clearRecords,
  clearSpellCards,
  clearTiming,
  progressBefore,
} from '../view/bossClearView.ts'
import { type OutcomeView, stageExpText } from '../view/outcomeView.ts'
import { missionsAfterClear } from '../view/stageView.ts'
import { OverScreen } from './OverScreen.tsx'
import { type PlayProps, sendGame } from './shared.ts'
import { RewardArts } from './stage/RewardArts.tsx'
import { StageCelebration } from './stage/StageCelebration.tsx'

type Props = PlayProps & { readonly view: OutcomeView }

/** 仲間の成長を表示するころ */
const LEVEL_UP_AT_MS = 800

export function BossClearScreen(props: Props) {
  const { save, ctx, dispatch, guard, view } = props
  const mode = save.profile.display
  const reduced = useReducedMotion()
  const pages = clearPages(view)
  const spells = clearSpellCards(view)
  const [index, setIndex] = useState(0)
  const [skipped, setSkipped] = useState(false)
  const page = pages[index] ?? 'again'
  const last = index >= pages.length - 1

  const missions = missionsAfterClear(save, ctx)
  const newCrown = missions?.some((m) => m.isNew) ?? false
  const records = clearRecords(view)
  const extras = view.levelUps.length > 0 || records.length > 0 || newCrown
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
  // レベルアップの音は、もらった物の枚で（勝った瞬間のファンファーレは sfx.ts の transitionSfx）
  const levelUp = page !== 'spell' && view.levelUps.length > 0
  useEffect(() => {
    if (levelUp) playSfx('levelUp', LEVEL_UP_AT_MS)
  }, [levelUp])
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
  if (page !== 'spell') {
    const { gains } = growthRows(view, mode, {
      exp: view.exp,
      expText: stageExpText(save, view.exp),
      shards: view.stageShards,
      feathers: view.feathers,
      stage: true,
      spells: false,
      cooldown: (spell) => ctx.balance.spells[spell].cooldown,
      catalog: ctx.content.art,
    })
    return (
      <StageCelebration
        view={view}
        index={null}
        missions={missions}
        content={ctx.content}
        mode={mode}
        guard={guard}
        tip={null}
        rewardArts={
          !skipped && <RewardArts save={save} ctx={ctx} transition={props.state.transition} />
        }
        gains={gains}
        extras={
          records.length > 0 && (
            <div className="bc-records">
              <b>
                <Ruby text={say(OUTCOME.newRecord)} mode={mode} />
              </b>
              {records.map((field) => (
                <span key={field}>
                  <Ruby text={recordText(field, view)} mode={mode} />
                </span>
              ))}
            </div>
          )
        }
        from={(id) => progressBefore(save, id, view, ctx)}
        reveal={!skipped && timing.revealMs > 0}
        next={onNext}
        nextLabel={nextLabel}
      />
    )
  }
  return (
    <OverScreen area={view.area} isBoss catalog={ctx.content.art} ray onTap={onNext}>
      <div className="bc bc-spell" style={{ '--ready': `${timing.guardMs}ms` } as CSSProperties}>
        <h1 className="bc-head">
          <Ruby text={spells.title} mode={mode} />
        </h1>
        {spells.cards.map(({ spell, note }) => (
          <div key={spell} className="bc-spell">
            <span className="bc-spell-icon">
              <Icon name={SPELL_ICON[spell]} />
            </span>
            <b className="bc-spell-name">
              <Ruby text={say(SPELL_TEXT[spell].name)} mode={mode} />
            </b>
            <p className="bc-spell-note">
              <Ruby text={note} mode={mode} />
            </p>
            <p className="bc-spell-when">
              <Ruby text={say(SPELL_TEXT[spell].when)} mode={mode} />
            </p>
          </div>
        ))}
        <button type="button" className="bc-next clr-next" onClick={onNext}>
          <span className="msg-next-label">
            {nextLabel}
            <i className="msg-next-arrow" aria-hidden="true">
              ▼
            </i>
          </span>
        </button>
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
