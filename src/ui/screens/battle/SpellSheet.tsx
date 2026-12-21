// いそ の スキルの窓（M19 の D11・U4・U5）：［スキル］→ スキルのボタンの一覧（アイコン・名前・待ち）。
// 使えるスキルは押すとすぐ使う。長押し（か、使えないスキルを押す）と、そのスキルの説明と［つかう］［もどる］
// （いその指摘 2026-12-12「2回タップが要る。長押しで説明、普通のタップは即決定」）。説明は一度に全部出さない（U4）。
// 顔を押した窓（MemberSheet）と同じ形にそろえる。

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
import { useLongPress } from '../../components/useLongPress.ts'
import { Window } from '../../components/Window.tsx'
import type { BattleView } from '../../view/battleView.ts'

type Props = {
  readonly view: BattleView
  readonly mode: DisplayMode
  readonly boss: boolean
  /** 光らせるスキル（新しいスキルの案内・危険時の いやし） */
  readonly glow: SpellId | null
  readonly onCast: (spell: SpellId) => () => void
  readonly onClose: () => void
}

export function SpellSheet({ view, mode, boss, glow, onCast, onClose }: Props) {
  // 説明を開いているスキル（表示だけの一時的な状態）
  const [picked, setPicked] = useState<SpellId | null>(null)
  const chosen = view.spells.find((s) => s.spell === picked) ?? null

  if (chosen !== null) {
    const text = SPELL_TEXT[chosen.spell]
    // 待ちの粒：使ってからの「まつ」回数のうち、もう過ぎた分を光らせる（仲間の窓の粒と同じ形）
    const passed = chosen.waitMax - chosen.wait
    const readyNote = chosen.castable
      ? say(BATTLE.memberReadyNote)
      : chosen.wait > 0 && !chosen.perStage
        ? say(BATTLE.spellWaitNote, { n: chosen.wait })
        : (chosen.reason ?? '')
    return (
      // 仲間の窓（MemberSheet）と同じ形：見出し（アイコン・名前）→「こうか」の欄 →「まちじかん」の欄 → ボタン
      <Window className="sheet msheet" boss={boss} role="dialog">
        <div className="mhead">
          <span className="mhead-pic mhead-spell">
            <Icon name={SPELL_ICON[chosen.spell]} />
          </span>
          <span className="mhead-body">
            <b className="mhead-name">
              <Ruby text={say(text.name)} mode={mode} />
            </b>
            <small className="mhead-sub ruby-lines">
              <Ruby text={say(BATTLE.playerSkills, { name: view.playerName })} mode={mode} />
            </small>
          </span>
        </div>

        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.effectHead)} mode={mode} />
          </h3>
          <div className="msec-text">
            <small className="ruby-lines">
              <Ruby text={say(text.learned)} mode={mode} />
            </small>
            <small className="msec-sub ruby-lines">
              <Ruby text={say(text.when)} mode={mode} />
            </small>
          </div>
        </section>

        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.cooldownHead)} mode={mode} />
          </h3>
          <div className="msec-text">
            <small className="ruby-lines">
              <Ruby text={spellCooldownText(chosen.spell, chosen.waitMax)} mode={mode} />
            </small>
          </div>
          <div className={`msec-ready ${chosen.castable ? 'msec-ready-ok' : ''}`}>
            <span className="msec-dots" aria-hidden="true">
              {/* 1ステージに1回のスキルは粒を出さない（答えても進まないので。M26） */}
              {Array.from({ length: chosen.perStage ? 0 : chosen.waitMax }, (_, i) => (
                <i
                  // biome-ignore lint/suspicious/noArrayIndexKey: 粒の位置そのものが識別子
                  key={i}
                  className={i < passed ? 'on' : ''}
                />
              ))}
            </span>
            <span className="ruby-lines">
              <Ruby text={readyNote} mode={mode} />
            </span>
          </div>
        </section>

        <div className="sheet-actions">
          <CmdButton variant="quiet" onClick={() => setPicked(null)}>
            <Ruby text={say(BATTLE.back)} mode={mode} />
          </CmdButton>
          {chosen.castable ? (
            <CmdButton onClick={onCast(chosen.spell)}>
              <Ruby text={say(BATTLE.use)} mode={mode} />
            </CmdButton>
          ) : null}
        </div>
      </Window>
    )
  }

  return (
    <Window className="sheet" boss={boss} role="dialog">
      <div className="sheet-top">
        <Ruby text={say(BATTLE.playerSkills, { name: view.playerName })} mode={mode} />
        <small className="sheet-hold-hint ruby-lines">
          <Ruby text={say(BATTLE.skillHoldHint)} mode={mode} />
        </small>
      </div>
      <div className="sheet-grid">
        {view.spells.map((s) => (
          <SpellButton
            key={s.spell}
            spell={s}
            glow={glow === s.spell && s.castable}
            mode={mode}
            onCast={onCast(s.spell)}
            onDetail={() => setPicked(s.spell)}
          />
        ))}
      </div>
      <CmdButton variant="quiet" wide onClick={onClose} className="sheet-close">
        <Ruby text={say(COMMON.close)} mode={mode} />
      </CmdButton>
    </Window>
  )
}

/** スキルのボタン：使えるなら押すとすぐ使う、長押しで説明。使えないなら押すと説明（なぜ使えないかが分かる） */
function SpellButton({
  spell,
  glow,
  mode,
  onCast,
  onDetail,
}: {
  readonly spell: BattleView['spells'][number]
  readonly glow: boolean
  readonly mode: DisplayMode
  readonly onCast: () => void
  readonly onDetail: () => void
}) {
  const press = useLongPress(onDetail, spell.castable ? onCast : onDetail)
  return (
    <button
      type="button"
      className={`sbtn ${spell.castable ? '' : 'sbtn-dim'} ${glow ? 'q-glow q-glow-green' : ''}`}
      data-spell={spell.spell}
      {...press}
    >
      <Icon name={SPELL_ICON[spell.spell]} />
      <b>
        <Ruby text={say(SPELL_TEXT[spell.spell].name)} mode={mode} />
      </b>
      {spell.wait > 0 ? (
        <small className="sbtn-wait">
          {/* 1ステージに1回のスキルは待たないので時計を出さない（M26） */}
          {spell.perStage ? null : <Icon name="clock" />}
          <Ruby
            text={
              spell.perStage ? say(SKILL_BATTLE.usedChip) : say(BATTLE.spellWait, { n: spell.wait })
            }
            mode={mode}
          />
        </small>
      ) : null}
    </button>
  )
}
