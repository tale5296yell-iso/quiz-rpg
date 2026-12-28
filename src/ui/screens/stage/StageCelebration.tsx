import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { Content } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, OUTCOME, STAGE } from '../../../text/screens.ts'
import { AttackGrowth } from '../../components/AttackGrowth.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { clearBadges, EvolvedLines, NextLevelBar } from '../../components/Reward.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import { celebrationParty, type OutcomeView } from '../../view/outcomeView.ts'
import type { MissionView } from '../../view/stageView.ts'
import { OverScreen } from '../OverScreen.tsx'
import type { PlayProps } from '../shared.ts'
import { WhistleIcon } from '../whistle/WhistleIcon.tsx'
import { crownsLabel, MissionList } from './Missions.tsx'
import './celebration.css'

type Props = {
  view: OutcomeView
  missions: readonly MissionView[] | null
  content: Pick<Content, 'art' | 'areas'>
  mode: DisplayMode
  tip: string | null
  gains: ReactNode
  extras: ReactNode
  guard: PlayProps['guard']
} & (
  | { index: number; hint: boolean; next: () => void; exit: () => void }
  | {
      index: null
      next: () => void
      nextLabel: ReactNode
      from: (id: string) => number
      reveal: boolean
    }
)

function Medal({ done }: { done: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 88 70" className={done ? 'won' : 'empty'}>
      <g
        stroke={done ? '#754013' : '#dedecb'}
        fill={done ? 'url(#gGold)' : '#122135cc'}
        strokeWidth={done ? 1.6 : 3}
        strokeLinejoin="round"
      >
        <path d="M8 20L28 42L44 10L60 42L80 20L71 57L17 57Z" />
        <circle cx="8" cy="18" r="5" />
        <circle cx="44" cy="9" r="6" />
        <circle cx="80" cy="18" r="5" />
        <rect x="14" y="51" width="60" height="11" rx="4" />
        {done && (
          <>
            <path d="M44 28L54 40L44 52L34 40Z" fill="url(#gRuby)" />
            <path
              d="M17 54H70M18 47L13 31M68 47L74 31"
              stroke="#fff7bf"
              fill="none"
              strokeWidth="2"
            />
            <g fill="url(#gGem)">
              <circle cx="24" cy="44" r="3.2" />
              <circle cx="64" cy="44" r="3.2" />
            </g>
          </>
        )}
      </g>
    </svg>
  )
}

function Report({
  missions,
  view,
  mode,
  tip,
  close,
}: Pick<Props, 'missions' | 'view' | 'mode' | 'tip'> & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useDialogBack(close)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      data-own-tap=""
      aria-label={toPlainText(say(STAGE.report))}
      className="stage-report"
      onCancel={close}
    >
      {missions && (
        <>
          <h2>
            <Ruby text={crownsLabel(missions)} mode={mode} />
          </h2>
          <MissionList missions={missions} mode={mode} className="mission-list-clear" />
        </>
      )}
      <h2>
        <Ruby text={say(STAGE.growth)} mode={mode} />
      </h2>
      {view.members.map((m) => {
        const up = view.levelUps.find((u) => u.id === m.id)
        return (
          <div className="report-member" key={m.id}>
            <NextLevelBar member={m} d={0} mode={mode} />
            {up && <AttackGrowth attack={up.attack} mode={mode} />}
            {up?.evolved && (
              <EvolvedLines
                monster={m.monster}
                tier={up.tier}
                mode={mode}
                artName={up.artName}
                growthNote={up.growthNote}
              />
            )}
          </div>
        )
      })}
      {tip && (
        <p className="stc-tip ruby-lines">
          <Ruby text={tip} mode={mode} />
        </p>
      )}
      <CmdButton className="stage-report-close" variant="primary" wide onClick={close}>
        <Ruby text={say(COMMON.back)} mode={mode} />
      </CmdButton>
    </dialog>
  )
}

/** 通常面とぬし戦で、王冠・仲間・報酬・記録の見せ方をそろえる。 */
export function StageCelebration(props: Props) {
  const { view, index, mode, missions, content, tip, gains, extras, guard, next } = props
  const party = celebrationParty(view.members, content)
  const boss = index === null
  const [open, setOpen] = useState(false)
  const show = guard(() => setOpen(true))
  const stage = boss ? undefined : view.area.stages[index]
  const badges = clearBadges(view)
  const title = say(STAGE.report)
  return (
    <OverScreen
      area={view.area}
      isBoss={boss}
      stageIndex={index}
      catalog={content.art}
      stageField={stage?.fields?.at(-1)}
      ray={boss}
      onTap={boss && !open ? next : undefined}
    >
      <div className={boss ? `celebration bc ${props.reveal ? 'bc-reveal' : ''}` : 'celebration'}>
        <header>
          {boss ? (
            <h1 aria-label={toPlainText(say(OUTCOME.areaCleared, { area: view.area.name }))}>
              <span className="bc-area">
                <Ruby text={view.area.name} mode={mode} />
              </span>
              <span className="bc-clear">
                <Ruby text={say(OUTCOME.clearWord)} mode={mode} />
              </span>
            </h1>
          ) : (
            <>
              <p>
                <Ruby text={view.area.name} mode={mode} />
                {stage?.name && (
                  <>
                    {' '}
                    ・ <Ruby text={stage.name} mode={mode} />
                  </>
                )}
              </p>
              <h1>
                <Ruby text={say(STAGE.cleared, { n: index + 1 })} mode={mode} />
              </h1>
            </>
          )}
          {missions && (
            <button
              type="button"
              className="stage-crowns"
              onClick={show}
              aria-label={toPlainText(`${crownsLabel(missions)} ${title}`)}
              aria-haspopup="dialog"
            >
              {missions.map((m, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 目標の順は固定
                <Medal key={i} done={m.done} />
              ))}
            </button>
          )}
          {badges.length > 0 && (
            <div className="victory-ribbon">
              <Ruby text={badges.join('　')} mode={mode} />
            </div>
          )}
        </header>
        <div
          className="celebration-party"
          style={{ '--tallest': Math.max(1, ...party.map((m) => m.scale)) } as CSSProperties}
        >
          {party.map(({ monster, id, scale, aspect }) => (
            <div
              key={id}
              className="celebration-member"
              style={{ '--member-scale': scale, '--member-aspect': aspect } as CSSProperties}
            >
              <MonsterArt
                art={monster.art}
                catalog={content.art}
                label={toPlainText(monster.name)}
              />
            </div>
          ))}
        </div>
        <section className="celebration-panel">
          <h2>
            <Ruby
              text={say(view.levelUps.length ? OUTCOME.levelUpShort : STAGE.growth)}
              mode={mode}
            />
          </h2>
          <div className="celebration-stats">
            {view.members.map((m) => {
              const up = view.levelUps.find((u) => u.id === m.id)
              return (
                <div key={m.id}>
                  <b>
                    <Ruby text={m.monster.name} mode={mode} />
                  </b>
                  <strong className={up ? 'raised' : ''}>
                    {say(COMMON.level, { level: m.level })}
                    {up ? ' ↑' : ''}
                  </strong>
                  <small>
                    <Ruby
                      mode={mode}
                      text={
                        up
                          ? say(OUTCOME.growth, { hp: up.maxHpGain })
                          : m.toNext === null
                            ? say(OUTCOME.maxLevelShort)
                            : say(OUTCOME.nextLevelShort, { exp: m.toNext })
                      }
                    />
                  </small>
                  {boss && m.progress !== null && (
                    <span
                      className="bc-bar"
                      role="img"
                      aria-label={`${Math.round(m.progress * 100)}%`}
                      style={{ '--from': props.from(m.id), '--to': m.progress } as CSSProperties}
                    >
                      <i />
                    </span>
                  )}
                  {up?.evolved && (
                    <small>
                      <Ruby text={say(OUTCOME.evolvedShort)} mode={mode} />
                    </small>
                  )}
                </div>
              )
            })}
          </div>
          {extras}
          {gains}
          <button type="button" className="stage-report-open" aria-haspopup="dialog" onClick={show}>
            <Ruby text={title} mode={mode} />
          </button>
        </section>
        {boss ? (
          <CmdButton className="clr-next" variant="primary" wide go onClick={next}>
            <span className="msg-next-label">{props.nextLabel}</span>
          </CmdButton>
        ) : (
          <div className="stc-btns">
            <CmdButton variant="primary" wide go onClick={guard(next)}>
              <Ruby text={say(STAGE.nextStage)} mode={mode} />
            </CmdButton>
            <button type="button" className="stc-to-list" onClick={guard(props.exit)}>
              {props.hint && <WhistleIcon />}
              <span>
                <Ruby text={say(STAGE.toList)} mode={mode} />
                {props.hint && (
                  <small>
                    <Ruby text={say(STAGE.whistleReady)} mode={mode} />
                  </small>
                )}
              </span>
            </button>
          </div>
        )}
      </div>
      {open && (
        <Report
          missions={missions}
          view={view}
          mode={mode}
          tip={tip}
          close={() => setOpen(false)}
        />
      )}
    </OverScreen>
  )
}
