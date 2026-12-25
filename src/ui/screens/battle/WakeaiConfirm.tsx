// わけあい（M29）。決定するまでは HP も使用回数も変えない。

import { useId, useLayoutEffect, useRef } from 'react'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import type { WakeaiView } from '../../view/battleView.ts'

type Props = {
  readonly view: WakeaiView
  readonly mode: DisplayMode
  readonly onClose: () => void
  readonly onConfirm: () => void
}

export function WakeaiConfirm({ view, mode, onClose, onConfirm }: Props) {
  useDialogBack(onClose)
  const { from, to, amount, aims } = view
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  // 確認中は背面のジャンルや仲間をキーボードからも選べないようにする。
  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      className="qmodal wakeai-dialog"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <Window className="qmodal-win wakeai-win">
        <h2 id={title} className="qmodal-title ruby-lines">
          <Ruby text={say(SKILL_BATTLE.wakeaiTitle, { n: amount })} mode={mode} />
        </h2>
        {[from, to].map((m) => (
          <div className="msec" key={m.id}>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <Ruby text={m.monster.name} mode={mode} />
              <small>
                <Ruby
                  text={say(m === from ? SKILL_BATTLE.wakeaiGive : SKILL_BATTLE.wakeaiTake)}
                  mode={mode}
                />
              </small>
            </div>
            <b className="wakeai-hp tabular-nums">
              HP {m.hp} → {m.hp + (m === from ? -amount : amount)}
            </b>
          </div>
        ))}
        {aims.map((aim) => (
          <p
            key={aim.id}
            className="wakeai-aim flex flex-wrap justify-between gap-1 text-orange-200"
          >
            <span>
              <Ruby text={aim.name} mode={mode} />
            </span>
            <span>
              <Ruby text={aim.label} mode={mode} />
            </span>
          </p>
        ))}
        <div className="sheet-actions">
          <CmdButton variant="quiet" onClick={onClose}>
            <Ruby text={say(SKILL_BATTLE.koutaiCancel)} mode={mode} />
          </CmdButton>
          <CmdButton variant="primary" onClick={onConfirm}>
            <Ruby text={say(SKILL_BATTLE.wakeaiOk)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </dialog>
  )
}
