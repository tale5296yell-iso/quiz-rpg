// ステータスの画面（M10 の C7・D9。ユーザーの要望1、M19 の D12）：いそ の名前と記録（図鑑・弱点・コンボ）、
// いそ の スキル（覚えたもの・まだのもの）、仲間ごとの欄（顔・得意・名前・Lv・HP・スキル・次の Lv まで）。
// 判断は statusView（純粋関数）。地図の上の帯のプレイヤーの札から開き、［戻る］で地図へ。

import { useId, useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { ART_URLS } from '../../data/load.ts'
import type { DisplayMode, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME, STATUS } from '../../text/screens.ts'
import { Bar } from '../components/Bar.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterFace } from '../components/MonsterFace.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SPELL_ICON, spellCooldownText } from '../components/SpellCard.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { menuBackdropUrl } from '../view/mapView.ts'
import { statusView } from '../view/statusView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'

export function StatusScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const [showMembers, setShowMembers] = useState(false)
  const mode = save.profile.display
  const v = statusView(save, ctx)
  const [spell, setSpell] = useState<(typeof v.spells)[number] | null>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const switchList = (members: boolean) => {
    if (showMembers === members) return
    setShowMembers(members)
    tabs.current?.parentElement?.scrollTo(0, 0)
  }
  const landscape = menuBackdropUrl(ctx.content.art, 'title', ART_URLS)
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  return (
    <>
      <MenuScreen
        className="status-screen"
        catalog={ctx.content.art}
        progress={{ areas: ctx.content.areas, save }}
        heading={say(STATUS.heading)}
        mode={mode}
        footer={
          <CmdButton variant="primary" wide onClick={back}>
            <Ruby text={say(COMMON.back)} mode={mode} />
          </CmdButton>
        }
      >
        <Window className="st-win">
          <div className="st-hero">
            {landscape !== null ? <img src={landscape} alt="" /> : null}
            <Emblem />
            <b>{save.profile.name}</b>
            <span>
              <Icon name="crown" />
              <Ruby text={say(STATUS.cleared)} mode={mode} />
              {save.progress.clearedAreaIds.length}/{ctx.content.areas.length}
            </span>
          </div>
          <dl className="st-recs">
            {(
              [
                ['book', STATUS.zukan, v.zukanMet, v.zukanTotal],
                ['star', STATUS.rare, v.zukanRare.met, v.zukanRare.total],
                ['eye', STATUS.weaknessFound, v.weaknessKnown],
                ['combo', STATUS.bestCombo, v.bestCombo],
              ] as const
            ).map(([icon, label, count, total]) =>
              total === 0 ? null : (
                <div key={icon}>
                  <dt>
                    <Icon name={icon} />
                    <Ruby text={say(label)} mode={mode} />
                  </dt>
                  <dd>
                    {count}
                    {total !== undefined ? <small>/{total}</small> : null}
                  </dd>
                </div>
              ),
            )}
          </dl>
        </Window>

        <div className="st-switch" ref={tabs}>
          <button
            type="button"
            aria-pressed={!showMembers}
            onClick={guard(() => switchList(false))}
          >
            <Icon name="spell" />
            <Ruby text={say(BATTLE.skillHead)} mode={mode} />
            <small>
              {v.spells.filter((s) => s.learned).length}/{v.spells.length}
            </small>
          </button>
          <button
            type="button"
            aria-pressed={showMembers}
            disabled={!v.members.length}
            onClick={guard(() => switchList(true))}
          >
            <Icon name="mate" />
            <Ruby text={say(STATUS.members)} mode={mode} />
            <small>{v.members.length}</small>
          </button>
        </div>
        {!showMembers ? (
          <ul className="st-spells">
            {v.spells.map((s) => (
              <li key={s.id}>
                {s.learned ? (
                  <button type="button" onClick={guard(() => setSpell(s))} aria-haspopup="dialog">
                    <span className="st-gem">
                      <Icon name={SPELL_ICON[s.id]} />
                    </span>
                    <span>
                      <b>
                        <Ruby text={say(SPELL_TEXT[s.id].name)} mode={mode} />
                      </b>
                      <small>
                        <Icon
                          name={SPELL_TEXT[s.id].cooldownNote === undefined ? 'clock' : 'flag'}
                        />
                        <Ruby text={spellCooldownText(s.id, s.cooldown)} mode={mode} />
                      </small>
                    </span>
                  </button>
                ) : (
                  <div className="st-locked">
                    <Icon name="lock" />
                    <Ruby text={say(STATUS.notYet, { n: s.clears })} mode={mode} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="st-members">
            {[...v.members]
              .sort((a, b) => Number(b.inParty) - Number(a.inParty))
              .map((m) => (
                <li key={m.id} className="st-member">
                  <span className="st-member-pic">
                    <MonsterFace
                      art={m.monster.art}
                      catalog={ctx.content.art}
                      label={toPlainText(m.monster.name)}
                      className="face-art face-emoji"
                    />
                    <span className="face-fav">
                      <GenreIcon genre={m.monster.favorite} />
                    </span>
                  </span>
                  <span className="st-member-body">
                    <span className="st-member-head">
                      <b className="ruby-lines">
                        <Ruby text={m.monster.name} mode={mode} />
                      </b>
                      <span className="st-lv">Lv {m.level}</span>
                      {m.inParty ? (
                        <span className="st-party ruby-lines">
                          <Ruby text={say(STATUS.inParty)} mode={mode} />
                        </span>
                      ) : null}
                    </span>
                    <span className="st-row">
                      <span className="st-key">HP</span>
                      <Bar value={m.hp} max={m.maxHp} tone="hp" />
                      <span className="st-val">
                        {m.hp}
                        <small>/{m.maxHp}</small>
                      </span>
                    </span>
                    <span className="st-member-skill ruby-lines">
                      <Icon name="spell" />
                      <Ruby text={m.skillName} mode={mode} />
                    </span>
                    <span className="st-next ruby-lines">
                      <span aria-hidden="true">
                        <i style={{ transform: `scaleX(${m.expRate})` }} />
                      </span>
                      <Ruby
                        text={
                          m.toNext === null
                            ? say(OUTCOME.maxLevel)
                            : say(OUTCOME.nextLevel, { exp: m.toNext })
                        }
                        mode={mode}
                      />
                    </span>
                  </span>
                </li>
              ))}
          </ul>
        )}
      </MenuScreen>
      {spell !== null ? (
        <SpellDetail spell={spell} mode={mode} close={() => setSpell(null)} />
      ) : null}
    </>
  )
}

function SpellDetail({
  spell,
  mode,
  close,
}: {
  spell: { id: SpellId; cooldown: number }
  mode: DisplayMode
  close: () => void
}) {
  const title = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useDialogBack(close)
  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="qmodal"
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <Window className="qmodal-win">
        <div className="qmodal-headbar">
          <h2 id={title} className="qmodal-title">
            <Ruby text={say(SPELL_TEXT[spell.id].name)} mode={mode} />
          </h2>
          <button
            type="button"
            className="qmodal-x"
            aria-label={toPlainText(say(COMMON.close))}
            onClick={close}
          >
            ✕
          </button>
        </div>
        <div className="st-detail ruby-lines">
          <span className="st-gem">
            <Icon name={SPELL_ICON[spell.id]} />
          </span>
          <b>
            <Ruby text={spellCooldownText(spell.id, spell.cooldown)} mode={mode} />
          </b>
          <p>
            <Ruby text={say(SPELL_TEXT[spell.id].learned)} mode={mode} />
          </p>
          <p>
            <Ruby text={say(SPELL_TEXT[spell.id].when)} mode={mode} />
          </p>
        </div>

        <CmdButton variant="primary" wide onClick={close}>
          <Ruby text={say(COMMON.close)} mode={mode} />
        </CmdButton>
      </Window>
    </dialog>
  )
}
