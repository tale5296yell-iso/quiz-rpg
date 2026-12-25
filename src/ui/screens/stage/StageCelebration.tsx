import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, OUTCOME, STAGE } from '../../../text/screens.ts'
import { AttackGrowth } from '../../components/AttackGrowth.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { clearBadges, EvolvedLines, NextLevelBar } from '../../components/Reward.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { OutcomeView } from '../../view/outcomeView.ts'
import type { MissionView } from '../../view/stageView.ts'
import { OverScreen } from '../OverScreen.tsx'
import type { PlayProps } from '../shared.ts'
import { WhistleIcon } from '../whistle/WhistleIcon.tsx'
import { crownsLabel, MissionList } from './Missions.tsx'
import './celebration.css'

type Props = {
  view: OutcomeView
  index: number
  missions: readonly MissionView[] | null
  catalog: ArtCatalog
  mode: DisplayMode
  hint: boolean
  tip: string | null
  gains: ReactNode
  extras: ReactNode
  guard: PlayProps['guard']
  next: () => void
  exit: () => void
}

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
              <EvolvedLines monster={m.monster} tier={up.tier} mode={mode} artName={up.artName} />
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

export function StageCelebration({
  view,
  index,
  mode,
  missions,
  catalog,
  hint,
  tip,
  gains,
  extras,
  guard,
  next,
  exit,
}: Props) {
  const [open, setOpen] = useState(false)
  const show = guard(() => setOpen(true))
  const stage = view.area.stages[index]
  const badges = clearBadges(view)
  const title = say(STAGE.report)
  return (
    <OverScreen
      area={view.area}
      isBoss={false}
      stageIndex={index}
      catalog={catalog}
      stageField={stage?.fields?.at(-1)}
    >
      <div className="celebration">
        <header>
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
        <div className="celebration-party">
          {view.members.map(({ monster, id }) => (
            <MonsterArt
              key={id}
              art={monster.art}
              catalog={catalog}
              label={toPlainText(monster.name)}
            />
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
        <div className="stc-btns">
          <CmdButton variant="primary" wide go onClick={guard(next)}>
            <Ruby text={say(STAGE.nextStage)} mode={mode} />
          </CmdButton>
          <button type="button" className="stc-to-list" onClick={guard(exit)}>
            {hint && <WhistleIcon />}
            <span>
              <Ruby text={say(STAGE.toList)} mode={mode} />
              {hint && (
                <small>
                  <Ruby text={say(STAGE.whistleReady)} mode={mode} />
                </small>
              )}
            </span>
          </button>
        </div>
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
