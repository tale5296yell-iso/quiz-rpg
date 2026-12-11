// 仲間の一覧（M20 の D8）：地図の上の帯の［仲間］から開く。上に ほしのかけら の数。
// エリアの見出しごとに顔の札（顔・得意・名前・Lv・仲よし★。★3 は金のふち）。押すと詳しい窓
// （大きな絵・Lv と最大HP・とくい・スキル・次の Lv まで・仲よし）。判断は companionsView（純粋関数）。

import { useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { COMPANION_SKILL_TEXT, GENRE_TEXT } from '../../text/names.ts'
import { COMMON, COMPANIONS, OUTCOME, WHISTLE } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { type CompanionCard, companionsView } from '../view/companionsView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'

export function CompanionsScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = companionsView(save, ctx)
  const [open, setOpen] = useState<string | null>(null)
  const card = view.groups.flatMap((g) => g.cards).find((c) => c.id === open) ?? null
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  return (
    <MenuScreen
      catalog={ctx.content.art}
      heading={say(COMPANIONS.heading)}
      mode={mode}
      footer={
        <CmdButton variant="primary" wide onClick={back}>
          <Ruby text={say(COMMON.back)} mode={mode} />
        </CmdButton>
      }
    >
      <p className="cp-shards ruby-lines">
        <Ruby text={say(WHISTLE.shards, { n: view.shards })} mode={mode} />
      </p>
      {view.groups.length === 0 ? (
        <Window className="zk-win">
          <p className="ruby-lines">
            <Ruby text={say(COMPANIONS.empty)} mode={mode} />
          </p>
        </Window>
      ) : null}
      {view.groups.map((g) => (
        <Window key={g.area.id} className="zk-win">
          <p className="zk-area">
            <span className="ruby-lines">
              <Ruby text={g.area.name} mode={mode} />
            </span>
            <b>
              <Ruby text={say(COMPANIONS.count, { n: g.cards.length })} mode={mode} />
            </b>
          </p>
          <div className="cp-grid">
            {g.cards.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pick cp-card ${c.bond >= 3 ? 'pick-gold' : ''}`}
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
              </button>
            ))}
          </div>
        </Window>
      ))}
      {card !== null ? (
        <CompanionDetail card={card} save={save} ctx={ctx} onClose={guard(() => setOpen(null))} />
      ) : null}
    </MenuScreen>
  )
}

function CompanionDetail({
  card,
  save,
  ctx,
  onClose,
}: {
  readonly card: CompanionCard
  readonly save: PlayProps['save']
  readonly ctx: PlayProps['ctx']
  readonly onClose: () => void
}) {
  const mode = save.profile.display
  const skill = COMPANION_SKILL_TEXT[card.monster.skill]
  const genre = say(GENRE_TEXT[card.monster.favorite].name)
  return (
    <div className="sheetm-wrap zk-detail-wrap">
      <button
        type="button"
        className="sheetm-back"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <Window
        className={`sheetm zk-detail cp-detail ${card.bond >= 3 ? 'cp-gold' : ''}`}
        role="dialog"
        ariaModal
      >
        <div className="zk-detail-art">
          <MonsterArt
            art={card.monster.art}
            catalog={ctx.content.art}
            label={toPlainText(card.monster.name)}
          />
        </div>
        <h2 className="sheetm-title ruby-lines">
          <Ruby text={card.monster.name} mode={mode} />
          <small className="cp-lv">
            <Ruby text={say(BATTLE.level, { n: card.level })} mode={mode} />
          </small>
          {card.inParty ? (
            <span className="zk-boss-tag">
              <Ruby text={say(COMPANIONS.inParty)} mode={mode} />
            </span>
          ) : null}
        </h2>
        <p className="zk-detail-row ruby-lines">
          <Ruby text={say(COMPANIONS.maxHp, { n: card.maxHp })} mode={mode} />
          <span className="zk-defeated">
            <Ruby
              text={
                card.toNext === null
                  ? say(OUTCOME.maxLevelShort)
                  : say(OUTCOME.nextLevel, { exp: card.toNext })
              }
              mode={mode}
            />
          </span>
        </p>
        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.favorite)} mode={mode} />
          </h3>
          <div className="msec-row">
            <span className="face-fav msec-icon">
              <GenreIcon genre={card.monster.favorite} />
            </span>
            <span className="msec-text">
              <b>
                <Ruby text={genre} mode={mode} />
              </b>
              <small className="ruby-lines">
                <Ruby text={say(BATTLE.favoriteNote, { genre })} mode={mode} />
              </small>
            </span>
          </div>
        </section>
        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.skillHead)} mode={mode} />
          </h3>
          <div className="msec-text">
            <b className="msec-skill">
              <Ruby text={say(skill.name)} mode={mode} />
            </b>
            <small className="ruby-lines">
              <Ruby text={say(skill.note)} mode={mode} />
            </small>
          </div>
        </section>
        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(COMPANIONS.bondHead)} mode={mode} />
          </h3>
          <p className="msec-text ruby-lines">
            <b className="pick-bond">{'★'.repeat(card.bond)}</b>{' '}
            <Ruby
              text={
                card.nextBondIn === null
                  ? say(COMPANIONS.bondMax)
                  : say(WHISTLE.bondNext, { n: card.nextBondIn, s: card.bond + 1 })
              }
              mode={mode}
            />
          </p>
        </section>
        <CmdButton wide onClick={onClose}>
          <Ruby text={say(COMMON.close)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}
