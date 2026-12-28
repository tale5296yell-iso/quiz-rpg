// 編成は固定し、控えのページだけを切り替える。表示設定はこの画面を離れるまで保持。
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
import { companionRoster, rosterPosition, rosterRows, swipePage } from '../view/companionRoster.ts'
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
  const start = useRef<{ x: number; y: number } | null>(null)
  const all = view.groups.flatMap((g) => g.cards)
  const grid = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(360)
  const rows = rosterRows(
    height,
    skills,
    all.some((c) => c.legacySkill),
  )
  const { team, pages, jumps } = companionRoster(
    view,
    save.progress.party,
    ids,
    level,
    skills,
    rows,
  )
  const hasPages = pages.length > 0
  useLayoutEffect(() => {
    const el = grid.current
    if (!hasPages || !el) return
    const resize = () => setHeight(el.clientHeight)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasPages])
  const index = rosterPosition(pages, positions[order])
  const page = pages[index]
  const title = say(level ? C.pickLevel : C.pickArea)
  const canJump = ids === null && jumps.length > 1
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  function go(to: number) {
    const first = pages[to]?.cards[0]
    if (first) setPositions({ ...positions, [order]: first.id })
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
      {page ? (
        <>
          <div className="cp-pager">
            {canJump ? (
              <button
                className="cp-jump"
                type="button"
                aria-haspopup="dialog"
                onClick={guard(() => setPicking(true))}
              >
                <Ruby mode={mode} text={page.label} />
                <span aria-hidden="true">⌄</span>
              </button>
            ) : (
              <h2>
                <Ruby mode={mode} text={ids ? say(C.reserve) : page.label} />
              </h2>
            )}
            <span aria-live="polite">
              {page.cards.length < page.count &&
                `${page.start + 1}〜${page.start + page.cards.length} / `}
              <Ruby text={say(C.count, { n: page.count })} mode={mode} />
            </span>
            {pages.length > 1 && (
              <div className="cp-turn">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label={toPlainText(say(C.previous))}
                  onClick={guard(() => go(index - 1))}
                >
                  ‹
                </button>
                <button
                  type="button"
                  disabled={index === pages.length - 1}
                  aria-label={toPlainText(say(COMMON.next))}
                  onClick={guard(() => go(index + 1))}
                >
                  {!level && !ids && index === 0 && page.cards.length === page.count && (
                    <small>
                      <Ruby text={say(C.nextArea)} mode={mode} />
                    </small>
                  )}
                  ›
                </button>
              </div>
            )}
          </div>
          <div
            className="cp-grid"
            ref={grid}
            style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
            data-skills={skills}
            onTouchStart={(e) => {
              const t = e.touches[0]
              start.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
            }}
            onTouchEnd={(e) => {
              const from = start.current
              start.current = null
              const to = e.changedTouches[0]
              if (!from || !to) return
              const delta = swipePage(to.clientX - from.x, to.clientY - from.y)
              if (delta) guard(() => go(index + delta), { silent: true })()
            }}
          >
            {page.cards.map(card)}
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
          jumps={jumps}
          label={page?.label}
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
  jumps: readonly { label: string; page: number }[]
  label: string | undefined
  onPick: (index: number) => void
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
            key={j.page}
            aria-pressed={label === j.label}
            onClick={() => onPick(j.page)}
          >
            {label === j.label ? '✓ ' : null}
            <Ruby text={j.label} mode={mode} />
          </button>
        ))}
      </div>
    </dialog>
  )
}
