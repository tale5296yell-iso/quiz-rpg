// こうたい（いそ の スキル。M26 の D3）の選ぶ窓。2段：「だれと かわる？」顔ぶれ → 「だれが 来る？」連れていない仲間。
// 札と並べ方（おすすめ／レベル順）は、ステージの札の顔ぶれを選ぶ窓（PartyPicker）と同じ部品を使う。
// 中身（どの段か・だれを並べるか）は koutaiView が決める。取りやめられる（×・やめる）。2段目は もどる で1段目へ。

import { useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { COMMON, STAGE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { KoutaiPickerView } from '../../view/koutaiView.ts'
import { type PickOrder, sortPicks } from '../../view/stageView.ts'
import { PickFace } from '../stage/PartyPicker.tsx'

/** 押せる物の高さの下限（design.md 6.3） */
const TAP_MIN_PX = 56

type Props = {
  readonly view: KoutaiPickerView
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  /** 1段目で出す子を選んだ */
  readonly onOut: (id: string) => void
  /** 2段目で来る子を選んだ（ここで こうたい を送る） */
  readonly onIn: (id: string) => void
  /** 2段目から1段目へ */
  readonly onBack: () => void
  readonly onClose: () => void
}

export function KoutaiPicker({ view, catalog, mode, onOut, onIn, onBack, onClose }: Props) {
  useDialogBack(view.stage === 'out' ? onClose : onBack)
  const [order, setOrder] = useState<PickOrder>('recommend')
  const title = view.stage === 'out' ? SKILL_BATTLE.koutaiOutTitle : SKILL_BATTLE.koutaiInTitle
  const faint = say(BATTLE.faintedLabel)
  return (
    <div className="qmodal pp-modal">
      <Window className="qmodal-win pp-win" role="dialog" ariaModal>
        <div className="qmodal-headbar">
          <h2 className="qmodal-title ruby-lines">
            <Ruby text={say(title)} mode={mode} />
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="qmodal-x"
            aria-label={toPlainText(say(COMMON.close))}
          >
            ✕
          </button>
        </div>
        {view.stage === 'out' ? (
          <div className="pp-slots">
            {view.list.map((m) => (
              <PickFace
                key={m.id}
                member={m}
                catalog={catalog}
                mode={mode}
                refused={false}
                compact
                hp={{ value: m.hp, max: m.maxHp }}
                {...(m.fainted ? { mark: faint } : {})}
                onToggle={() => onOut(m.id)}
              />
            ))}
          </div>
        ) : (
          <>
            {/* 1段目で選んだ子（押すと1段目に戻る） */}
            <div className="pp-slots">
              <PickFace
                member={{ ...view.out, picked: true }}
                catalog={catalog}
                mode={mode}
                refused={false}
                compact
                {...(view.out.fainted ? { mark: faint } : {})}
                onToggle={onBack}
              />
            </div>
            <div className="pp-order">
              {(['recommend', 'level'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={order === o}
                  className={`pp-order-btn ${order === o ? 'pp-order-on' : ''}`}
                  // 戦闘の中の窓は、押せる物を すべて 56px 以上に（ステージ一覧の窓の 44px より高く。M26 の D10）
                  style={{ minHeight: TAP_MIN_PX }}
                  onClick={() => setOrder(o)}
                >
                  {order === o ? '〇 ' : ''}
                  <Ruby
                    text={say(o === 'level' ? STAGE.orderLevel : STAGE.orderRecommend)}
                    mode={mode}
                  />
                </button>
              ))}
            </div>
            <div className="pick-list pp-list">
              {sortPicks(view.list, order).map((m) => (
                <PickFace
                  key={m.id}
                  member={m}
                  catalog={catalog}
                  mode={mode}
                  refused={false}
                  onToggle={() => onIn(m.id)}
                />
              ))}
            </div>
          </>
        )}
        <CmdButton variant="quiet" wide onClick={view.stage === 'out' ? onClose : onBack}>
          <Ruby
            text={say(view.stage === 'out' ? SKILL_BATTLE.koutaiCancel : SKILL_BATTLE.koutaiBack)}
            mode={mode}
          />
        </CmdButton>
      </Window>
    </div>
  )
}
