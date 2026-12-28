// 仲間の一覧（M20 の D8）：地図の上の帯の［仲間］から開く。上に ほしのかけら の数。
// エリアの見出しごとに顔の札（顔・得意・名前・Lv・仲よし★）。押すと詳しい窓
// （大きな絵・Lv と最大HP・とくい・スキル・次の Lv まで・仲よし）。判断は companionsView（純粋関数）。

import { lazy, Suspense, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { say } from '../../text/entry.ts'
import { COMMON, COMPANIONS, WHISTLE } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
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
  const groups = view.groups
    .map((g) => ({ ...g, cards: g.cards.filter((c) => !ids || ids.has(c.id)) }))
    .filter((g) => g.cards.length)
  const sections = level
    ? [{ area: null, cards: groups.flatMap((g) => g.cards).sort((a, b) => b.level - a.level) }]
    : groups
  const card = all.find((c) => c.id === open) ?? null
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  return (
    <MenuScreen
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
      {sections.map((g) => (
        <Window key={g.area?.id ?? 'level'} className="zk-win">
          {g.area && (
            <p className="zk-area">
              <span className="ruby-lines">
                <Ruby text={g.area.name} mode={mode} />
              </span>
              <b>
                <Ruby text={say(COMPANIONS.count, { n: g.cards.length })} mode={mode} />
              </b>
            </p>
          )}
          <div className="cp-grid">
            {g.cards.map((c) => (
              <button
                key={c.id}
                type="button"
                className="pick cp-card"
                onClick={guard(() => setOpen(c.id))}
              >
                <span className="pick-pic">
                  <MonsterFace
                    art={c.monster.art}
                    catalog={ctx.content.art}
                    label={toPlainText(c.monster.name)}
                    className="face-art face-emoji"
                  />
                  <span className="face-fav">
                    <GenreIcon genre={c.monster.favorite} />
                  </span>
                </span>
                <span className="pick-name ruby-lines">
                  <Ruby text={c.monster.name} mode={mode} />
                </span>
                <small className="pick-sub">
                  Lv{c.level}
                  {c.bond > 1 ? <span className="pick-bond"> {'★'.repeat(c.bond)}</span> : null}
                </small>
                <small className="cs-skill">
                  <Ruby text={c.skillName} mode={mode} />
                </small>
              </button>
            ))}
          </div>
        </Window>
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
