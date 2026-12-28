// 編成は固定し、選んだグループの控えだけを縦にスクロールする。表示設定はこの画面を離れるまで保持。
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { DisplayMode } from '../../game/types.ts'
import { SEARCH } from '../../text/companionSearch.ts'
import { say } from '../../text/entry.ts'
import { COMPANIONS as C, COMMON, WHISTLE } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Icon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import '../theme/companionRoster.css'
import { companionRoster } from '../view/companionRoster.ts'
import { type CompanionCard, companionsView } from '../view/companionsView.ts'
import { CompanionDetail } from './CompanionDetail.tsx'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'

const SearchControls = lazy(() => import('./SearchControls.tsx'))

export function CompanionsScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = useMemo(() => companionsView(save, ctx), [save, ctx])
  const [open, setOpen] = useState<CompanionCard | null>(null)
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null)
  const [level, setLevel] = useState(false)
  const [skills, setSkills] = useState(false)
  const [picking, setPicking] = useState(false)
  const [positions, setPositions] = useState<{ area?: string; level?: string }>({})
  const order = level ? 'level' : 'area'
  const all = view.groups.flatMap((g) => g.cards)
  const grid = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const { team, groups } = companionRoster(view, save.progress.party, ids, level)
  const group = groups.find((g) => g.label === positions[order]) ?? groups[0]
  const title = say(level ? C.pickLevel : C.pickArea)
  const canJump = groups.length > 1
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  // タッチ端末で標準のスクロールバーが消えても、一覧の続きと現在位置が分かるようにする。
  useLayoutEffect(() => {
    const el = grid.current
    const bar = track.current
    if (!el || !bar) return
    const update = () => {
      const { clientHeight, scrollHeight, scrollTop } = el
      bar.hidden = scrollHeight <= clientHeight
      bar.style.setProperty('--size', String(clientHeight / scrollHeight))
      bar.style.setProperty('--offset', `${(100 * scrollTop) / scrollHeight}%`)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  })
  function go(label: string) {
    setPositions({ ...positions, [order]: label })
    setPicking(false)
  }
  function card(c: CompanionCard) {
    const art = { art: c.monster.art, catalog: ctx.content.art, label: toPlainText(c.monster.name) }
    const miss = ids !== null && !ids.has(c.id)
    return (
      <button
        type="button"
        className="cp-card"
        key={c.id}
        data-id={c.id}
        disabled={miss}
        onClick={guard(() => setOpen(c))}
      >
        {c.inParty || skills ? (
          <span className="cp-medallion">
            <MonsterFace {...art} className="face-art" />
            <small>Lv{c.level}</small>
          </span>
        ) : (
          <MonsterArt {...art} className="cp-figure" still />
        )}
        <span className="cp-summary">
          <b>
            <Ruby text={c.monster.name} mode={mode} />
          </b>
          {!c.inParty &&
            (skills ? (
              <span className="cp-ability" data-legacy={c.legacySkill}>
                <Icon name="spell" />
                <span>
                  <Ruby text={c.skillName} mode={mode} />
                </span>
              </span>
            ) : (
              <small>Lv{c.level}</small>
            ))}
        </span>
        {c.inParty && (
          <Bar value={c.currentHp} max={c.maxHp} tone="hp" danger={c.currentHp === 0} />
        )}
      </button>
    )
  }
  return (
    <MenuScreen
      className="cp-roster"
      catalog={ctx.content.art}
      progress={{ areas: ctx.content.areas, save }}
      mode={mode}
      footer={
        <>
          {canJump && (
            <CmdButton onClick={guard(() => setPicking(true))}>
              <Ruby text={title} mode={mode} />
            </CmdButton>
          )}
          <CmdButton variant="primary" wide onClick={back}>
            <Ruby text={say(COMMON.back)} mode={mode} />
          </CmdButton>
        </>
      }
    >
      <header className="cp-heading">
        <h1>
          <Ruby text={say(C.heading)} mode={mode} />{' '}
          <small>
            <Ruby text={say(C.count, { n: view.count })} mode={mode} />
          </small>
        </h1>
        <span className="cp-shards">
          <Icon name="shard" />
          <Ruby text={say(WHISTLE.shards, { n: view.shards })} mode={mode} />
        </span>
      </header>
      {team.length > 0 && (
        <section className="cp-team">
          <h2>
            <Ruby text={say(C.inParty)} mode={mode} />
          </h2>
          <div>{team.map(card)}</div>
        </section>
      )}
      {all.length > 0 && (
        <div className="cp-tools">
          <Suspense fallback={<div className="h-14" />}>
            <SearchControls
              items={all}
              ctx={ctx}
              mode={mode}
              count={ids?.size ?? all.length}
              level={level}
              onLevel={setLevel}
              onChange={(next) => {
                if (grid.current) grid.current.scrollTop = 0
                setIds(next)
                setPositions({})
              }}
            />
          </Suspense>
          <div className="cp-formats">
            {[C.faces, C.compare].map((label, i) => (
              <button
                type="button"
                aria-label={toPlainText(say(label))}
                key={label.text}
                aria-pressed={skills === (i === 1)}
                onClick={guard(() => setSkills(i === 1))}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path
                    d={
                      i === 0
                        ? 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
                        : 'M3 6h3M3 12h3M3 18h3M10 6h11M10 12h11M10 18h11'
                    }
                  />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
      {group ? (
        <>
          <div className="cp-pager">
            {canJump ? (
              <button
                className="cp-jump"
                type="button"
                aria-haspopup="dialog"
                onClick={guard(() => setPicking(true))}
              >
                <Ruby mode={mode} text={group.label} />
                <span aria-hidden="true">⌄</span>
              </button>
            ) : (
              <h2>
                <Ruby mode={mode} text={ids ? say(C.reserve) : group.label} />
              </h2>
            )}
            <span aria-live="polite">
              <Ruby text={say(C.count, { n: group.cards.length })} mode={mode} />
            </span>
          </div>
          <div className="cp-window">
            <div
              className="cp-grid"
              key={order + group.label + skills}
              ref={grid}
              data-skills={skills}
            >
              {group.cards.map(card)}
            </div>
            <div className="cp-track" ref={track} aria-hidden="true" hidden />
          </div>
        </>
      ) : (
        <p className="cp-empty ruby-lines">
          <Ruby
            text={say(
              !all.length ? C.empty : !ids ? C.noReserve : ids.size ? C.onlyTeam : SEARCH.none,
            )}
            mode={mode}
          />
        </p>
      )}
      {picking && (
        <RosterJump
          title={title}
          mode={mode}
          jumps={groups}
          label={group?.label}
          onPick={go}
          onClose={() => setPicking(false)}
        />
      )}
      {open && (
        <CompanionDetail
          card={open}
          catalog={ctx.content.art}
          mode={mode}
          onClose={guard(() => setOpen(null))}
        />
      )}
    </MenuScreen>
  )
}

function RosterJump({
  title,
  mode,
  jumps,
  label,
  onPick,
  onClose,
}: {
  title: string
  mode: DisplayMode
  jumps: readonly { label: string }[]
  label: string | undefined
  onPick: (label: string) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useDialogBack(onClose)
  useLayoutEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      className="cp-index"
      ref={dialog}
      aria-labelledby="cp-index-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header>
        <h2 id="cp-index-title">
          <Ruby text={title} mode={mode} />
        </h2>
        <button type="button" aria-label={toPlainText(say(COMMON.close))} onClick={onClose}>
          ✕
        </button>
      </header>
      <div>
        {jumps.map((j) => (
          <button
            type="button"
            key={j.label}
            aria-pressed={label === j.label}
            onClick={() => onPick(j.label)}
          >
            {label === j.label ? '✓ ' : null}
            <Ruby text={j.label} mode={mode} />
          </button>
        ))}
      </div>
    </dialog>
  )
}
