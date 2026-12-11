// いそ の スキルの窓（M19 の D11・U4・U5）：2段。［スキル］→ スキルのボタンの一覧（アイコン・名前・待ち）→
// 1つを押すと、そのスキルの説明と［つかう］［もどる］。説明は一度に全部出さない（U4）。
// 顔を押した窓（MemberSheet）と同じ形にそろえる。

import { useState } from 'react'
import type { DisplayMode, SpellId } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { SPELL_TEXT } from '../../../text/names.ts'
import { COMMON } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { SPELL_ICON } from '../../components/SpellCard.tsx'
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
      : chosen.wait > 0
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
              <Ruby text={say(BATTLE.spellCooldown, { n: chosen.waitMax })} mode={mode} />
            </small>
          </div>
          <div className={`msec-ready ${chosen.castable ? 'msec-ready-ok' : ''}`}>
            <span className="msec-dots" aria-hidden="true">
              {Array.from({ length: chosen.waitMax }, (_, i) => (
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
      </div>
      <div className="sheet-grid">
        {view.spells.map((s) => (
          <button
            key={s.spell}
            type="button"
            className={`sbtn ${s.castable ? '' : 'sbtn-dim'} ${glow === s.spell && s.castable ? 'q-glow q-glow-green' : ''}`}
            onClick={() => setPicked(s.spell)}
          >
            <Icon name={SPELL_ICON[s.spell]} />
            <b>
              <Ruby text={say(SPELL_TEXT[s.spell].name)} mode={mode} />
            </b>
            {s.wait > 0 ? (
              <small className="sbtn-wait">
                <Icon name="clock" />
                <Ruby text={say(BATTLE.spellWait, { n: s.wait })} mode={mode} />
              </small>
            ) : null}
          </button>
        ))}
      </div>
      <CmdButton variant="quiet" wide onClick={onClose} className="sheet-close">
        <Ruby text={say(COMMON.close)} mode={mode} />
      </CmdButton>
    </Window>
  )
}
