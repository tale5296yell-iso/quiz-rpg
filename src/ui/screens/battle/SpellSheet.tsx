// 呪文のシート（M9 の D4・D10）：主人公の欄の上に開く窓。「たすける」（いやし が先頭）と「こうげき」の2段。
// ひのたま を唱えると いやし の MP が残らないときは、1回目のタップで確かめの文に変え、2回目で唱える。

import type { DisplayMode, SpellId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { SPELL_TEXT } from '../../../text/names.ts'
import { COMMON } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon, type IconName } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { BattleView } from '../../view/battleView.ts'

const SPELL_ICON: Readonly<Record<SpellId, IconName>> = {
  iyashi: 'heal',
  miyaburu: 'eye',
  futatsukeshi: 'book',
  hinotama: 'fire',
  mamorinotate: 'star',
  yobinaoshi: 'bulb',
}

type Props = {
  readonly view: BattleView
  readonly mode: DisplayMode
  readonly boss: boolean
  /** 光らせる呪文（新しい呪文の案内・危険時の いやし） */
  readonly glow: SpellId | null
  /** ひのたま の強さ（「ダメージ +2」。hinotamaBoost） */
  readonly boost: string
  readonly onCast: (spell: SpellId) => () => void
  readonly onClose: () => void
}

export function SpellSheet({ view, mode, boss, glow, boost, onCast, onClose }: Props) {
  const support = view.spells.filter((s) => s.group === 'support')
  const attack = view.spells.filter((s) => s.group === 'attack')
  const row = (s: BattleView['spells'][number]) => {
    const note =
      s.reason !== null
        ? say(s.reason)
        : s.spell === 'hinotama'
          ? say(BATTLE.spellsAttackNote, { boost })
          : null
    const cast = onCast(s.spell)
    return (
      <button
        key={s.spell}
        type="button"
        className={`srow ${s.group === 'attack' ? 'srow-attack' : ''} ${glow === s.spell && s.castable ? 'q-glow q-glow-green' : ''}`}
        disabled={!s.castable}
        onClick={cast}
      >
        <Icon name={SPELL_ICON[s.spell]} />
        <span>
          <b>
            <Ruby text={say(SPELL_TEXT[s.spell].name)} mode={mode} />
          </b>
          {note !== null ? (
            <small>
              <Ruby text={note} mode={mode} />
            </small>
          ) : null}
        </span>
        <span className="srow-mp">
          <Ruby text={say(BATTLE.mpCost, { mp: s.mpCost })} mode={mode} />
        </span>
      </button>
    )
  }
  return (
    <Window className="sheet" boss={boss} role="dialog">
      <div className="sheet-top">
        <Ruby text={say(BATTLE.spells)} mode={mode} />
        <span className="sheet-mp">MP {view.player.mp}</span>
      </div>
      {support.length > 0 ? (
        <>
          <p className="sheet-group">
            <Ruby text={say(BATTLE.spellsSupport)} mode={mode} />
          </p>
          <div className="sheet-list">{support.map(row)}</div>
        </>
      ) : null}
      {attack.length > 0 ? (
        <>
          <p className="sheet-group">
            <Ruby text={say(BATTLE.spellsAttack)} mode={mode} />
          </p>
          <div className="sheet-list">{attack.map(row)}</div>
        </>
      ) : null}
      <CmdButton variant="quiet" wide onClick={onClose} className="sheet-close">
        <Ruby text={say(COMMON.close)} mode={mode} />
      </CmdButton>
    </Window>
  )
}
