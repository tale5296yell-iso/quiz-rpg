// 主人公のスキル。技をタップしても選択が変わるだけ。発動や次の窓へ進む操作は下のボタンだけにする。

import { useState } from 'react'
import type { DisplayMode, SpellId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { SPELL_TEXT } from '../../../text/names.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { COMMON } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { SPELL_ICON, spellCooldownText } from '../../components/SpellCard.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { BattleView } from '../../view/battleView.ts'
import { spellGroups } from '../../view/spellGroups.ts'

type Props = {
  readonly view: BattleView
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly glow: SpellId | null
  readonly returnSpell: SpellId | null
  readonly onCast: (spell: SpellId) => () => void
  readonly onClose: () => void
}
export function SpellSheet({ view, mode, boss, glow, returnSpell, onCast, onClose }: Props) {
  useDialogBack(onClose)
  const groups = spellGroups(view.spells)
  // 確認を取り消した時は元の技へ。初回の案内やピンチなら該当する分類だけを開き、技は選択しない。
  const [tab, setTab] = useState(
    () => groups.find((g) => g.skills.some((s) => s.spell === (returnSpell ?? glow)))?.id,
  )
  const [picked, setPicked] = useState<SpellId | null>(returnSpell)
  const group = groups.find((g) => g.id === tab) ?? groups[0]
  const chosen = group?.skills.find((s) => s.spell === picked)
  const action =
    chosen?.spell === 'wakeai'
      ? BATTLE.skillConfirm
      : chosen?.spell === 'koutai' || chosen?.spell === 'erabiboshi'
        ? BATTLE.skillNext
        : BATTLE.use
  return (
    <Window className="sheet spell-sheet" boss={boss} role="dialog">
      <div className="sheet-body">
        <div className="sheet-top">
          <Ruby text={say(BATTLE.playerSkills, { name: view.playerName })} mode={mode} />
          <small>
            <Ruby text={say(BATTLE.skillTapHint)} mode={mode} />
          </small>
        </div>
        <div className="spell-tabs">
          {groups.map((g) => (
            <button
              type="button"
              key={g.id}
              data-group={g.id}
              aria-pressed={group === g}
              onClick={() => {
                if (group !== g) {
                  setPicked(null)
                  setTab(g.id)
                }
              }}
            >
              <Ruby text={say(g.label)} mode={mode} />
              <small data-ready={g.ready}>
                <span aria-hidden="true">{g.ready}</span>
                <span className="sr-only">
                  <Ruby text={say(BATTLE.skillCount, { n: g.ready })} mode={mode} />
                </span>
              </small>
            </button>
          ))}
        </div>
        <div className="sheet-grid">
          {group?.skills.map((s) => (
            <button
              type="button"
              key={s.spell}
              className={s.castable ? 'sbtn' : 'sbtn sbtn-dim'}
              data-spell={s.spell}
              aria-pressed={chosen === s}
              onClick={() => setPicked(s.spell)}
            >
              <Icon name={SPELL_ICON[s.spell]} />
              <b>
                <Ruby text={say(SPELL_TEXT[s.spell].name)} mode={mode} />
              </b>
              {s.wait > 0 ? (
                <small className="sbtn-wait">
                  {s.perStage ? null : <Icon name="clock" />}
                  <Ruby
                    text={
                      s.perStage ? say(SKILL_BATTLE.usedChip) : say(BATTLE.spellWait, { n: s.wait })
                    }
                    mode={mode}
                  />
                </small>
              ) : !s.castable ? (
                <small className="sbtn-wait">
                  <Ruby text={say(BATTLE.skillUnavailable)} mode={mode} />
                </small>
              ) : null}
            </button>
          ))}
        </div>
        <div className="spell-detail" aria-live="polite" aria-atomic="true">
          {chosen ? (
            <>
              <div className="spell-info">
                <b>
                  <Ruby text={say(SPELL_TEXT[chosen.spell].name)} mode={mode} />
                </b>
                <small>
                  <Ruby text={spellCooldownText(chosen.spell, chosen.waitMax)} mode={mode} />
                </small>
              </div>
              <div className="ruby-lines">
                <Ruby text={say(SPELL_TEXT[chosen.spell].learned)} mode={mode} />
              </div>
              {chosen.changes?.map((change) => (
                <div className="flex justify-between" key={change.key}>
                  <Ruby text={change.from} mode={mode} />
                  <Ruby text={change.to} mode={mode} />
                </div>
              ))}
              <small className={chosen.castable ? 'spell-ready' : 'spell-reason'}>
                <Icon name="clock" />
                <Ruby
                  text={
                    chosen.reason ??
                    say(
                      chosen.spell === 'miyaburu' || chosen.spell === 'iyashi'
                        ? BATTLE.skillBothPhases
                        : SPELL_TEXT[chosen.spell].when,
                    )
                  }
                  mode={mode}
                />
              </small>
            </>
          ) : (
            <>
              <b>
                <Ruby text={say(BATTLE.skillPick)} mode={mode} />
              </b>
              <div className="ruby-lines">
                <Ruby text={say(BATTLE.skillGuide)} mode={mode} />
              </div>
            </>
          )}
        </div>
      </div>
      <div className="sheet-actions">
        <CmdButton variant="quiet" className="sheet-close" onClick={onClose}>
          <Ruby text={say(COMMON.close)} mode={mode} />
        </CmdButton>
        <CmdButton
          variant="primary"
          className="spell-use"
          disabled={!chosen?.castable}
          onClick={() => {
            if (chosen?.castable) onCast(chosen.spell)()
          }}
        >
          <Ruby text={say(action)} mode={mode} />
        </CmdButton>
      </div>
    </Window>
  )
}
