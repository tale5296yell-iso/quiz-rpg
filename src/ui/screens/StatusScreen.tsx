// 主人公の冒険の記録と、覚える順に並ぶスキル。仲間の成長は地図の「仲間」にまとめる。

import { useId, useLayoutEffect, useRef, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { ART_URLS } from '../../data/load.ts'
import type { DisplayMode, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { COMMON, STATUS } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, Icon } from '../components/Icon.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SPELL_ICON, spellCooldownText } from '../components/SpellCard.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { menuBackdropUrl } from '../view/mapView.ts'
import { statusView } from '../view/statusView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { PlayProps } from './shared.ts'

export function StatusScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const v = statusView(save, ctx)
  const [spell, setSpell] = useState<(typeof v.spells)[number] | null>(null)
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

        <h2 className="st-skill-head">
          <Icon name="spell" />
          <Ruby text={say(BATTLE.skillHead)} mode={mode} />
          <small>
            {v.spells.filter((s) => s.learned).length}/{v.spells.length}
          </small>
        </h2>
        <ul className="st-spells">
          {v.spells.map((s) => (
            <li key={s.id}>
              {s.learned ? (
                <button type="button" onClick={guard(() => setSpell(s))} aria-haspopup="dialog">
                  <span className="st-gem" data-spell={s.id}>
                    <Icon name={SPELL_ICON[s.id]} />
                  </span>
                  <span>
                    <b>
                      <Ruby text={say(SPELL_TEXT[s.id].name)} mode={mode} />
                    </b>
                    <small>
                      <Icon name={SPELL_TEXT[s.id].cooldownNote === undefined ? 'clock' : 'flag'} />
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
          <span className="st-gem" data-spell={spell.id}>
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
