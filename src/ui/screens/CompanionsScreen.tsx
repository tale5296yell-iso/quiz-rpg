// 仲間の一覧。絞り込みと並び順を保ったまま、編成と共通の詳細画面を開く。

import { lazy, Suspense, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { SEARCH, SEARCH_EVOLUTION } from '../../text/companionSearch.ts'
import { say } from '../../text/entry.ts'
import { COMMON, COMPANIONS, OUTCOME, WHISTLE } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import '../theme/companionRoster.css'
import { companionRoster } from '../view/companionRoster.ts'
import { companionsView } from '../view/companionsView.ts'
import { CompanionDetail } from './CompanionDetail.tsx'
import { MenuScreen } from './MenuScreen.tsx'

import type { PlayProps } from './shared.ts'

const SearchControls = lazy(() => import('./SearchControls.tsx'))

export function CompanionsScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = companionsView(save, ctx)
  const [open, setOpen] = useState<string | null>(null)
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null)
  const [level, setLevel] = useState(false)
  const all = view.groups.flatMap((g) => g.cards)
  const sections = companionRoster(view, save.progress.party, ids, level)
  const card = all.find((c) => c.id === open) ?? null
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  return (
    <MenuScreen
      className="cp-roster"
      catalog={ctx.content.art}
      progress={{ areas: ctx.content.areas, save }}
      heading={say(COMPANIONS.heading)}
      mode={mode}
      footer={
        <CmdButton variant="primary" wide onClick={back}>
          <Ruby text={say(COMMON.back)} mode={mode} />
        </CmdButton>
      }
    >
      <p className="cp-shards ruby-lines">
        <Icon name="shard" />
        <Ruby text={say(WHISTLE.shards, { n: view.shards })} mode={mode} />
      </p>
      {view.groups.length === 0 ? (
        <Window className="zk-win">
          <p className="ruby-lines">
            <Ruby text={say(COMPANIONS.empty)} mode={mode} />
          </p>
        </Window>
      ) : null}
      {all.length > 0 && (
        <Suspense fallback={<div className="h-14" />}>
          <SearchControls
            items={all}
            ctx={ctx}
            mode={mode}
            count={ids?.size ?? all.length}
            level={level}
            onLevel={setLevel}
            onChange={setIds}
          />
        </Suspense>
      )}
      {all.length > 0 && sections.length === 0 && (
        <p className="ruby-lines">
          <Ruby text={say(SEARCH.none)} mode={mode} />
        </p>
      )}
      {sections.map((g) => (
        <section key={g.key} className="cp-group" data-team={g.key === 'team'}>
          {!level && (
            <h2 className="cp-group-title ruby-lines">
              {g.area === null && <Icon name="mate" />}
              <Ruby text={g.area?.name ?? say(COMPANIONS.inParty)} mode={mode} />
              <span aria-hidden="true" />
              <small>
                <Ruby text={say(COMPANIONS.count, { n: g.cards.length })} mode={mode} />
              </small>
            </h2>
          )}
          <div className="cp-grid">
            {g.cards.map((c) => (
              <button
                key={c.id}
                type="button"
                className="cp-card"
                onClick={guard(() => setOpen(c.id))}
              >
                <span className="cp-medallion">
                  <MonsterFace
                    art={c.monster.art}
                    catalog={ctx.content.art}
                    label={toPlainText(c.monster.name)}
                    className="face-art face-emoji"
                  />
                  <span className="face-fav">
                    <GenreIcon genre={c.monster.favorite} />
                  </span>
                  <span className="pick-bond">
                    {'★'.repeat(c.bond)}
                    <span>{'☆'.repeat(3 - c.bond)}</span>
                  </span>
                </span>
                <span className="cp-summary">
                  <span className="cp-line">
                    <span className="pick-name">
                      <Ruby text={c.monster.name} mode={mode} />
                    </span>
                    <small className="pick-sub">Lv{c.level}</small>
                    {level && c.inParty && (
                      <small className="cp-team-tag">
                        <Ruby text={say(COMPANIONS.inParty)} mode={mode} />
                      </small>
                    )}
                  </span>
                  <span className="cp-line cp-ability">
                    <Icon name="spell" />
                    <Ruby text={c.skillName} mode={mode} />
                    {c.evolved && (
                      <small>
                        <Ruby text={SEARCH_EVOLUTION.after} mode={mode} />
                      </small>
                    )}
                  </span>
                  <span className="cp-line cp-life">
                    HP
                    <Bar value={c.currentHp} max={c.maxHp} tone="hp" />
                    <span>
                      {c.currentHp}/{c.maxHp}
                    </span>
                  </span>
                  <span className="cp-line cp-next">
                    <span className="cp-meter" aria-hidden="true">
                      <i style={{ transform: `scaleX(${c.progress})` }} />
                    </span>
                    <Ruby
                      text={
                        c.toNext === null
                          ? say(OUTCOME.maxLevelShort)
                          : say(OUTCOME.nextLevel, { exp: c.toNext })
                      }
                      mode={mode}
                    />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {card !== null ? (
        <CompanionDetail
          card={card}
          catalog={ctx.content.art}
          mode={mode}
          onClose={guard(() => setOpen(null))}
        />
      ) : null}
    </MenuScreen>
  )
}
