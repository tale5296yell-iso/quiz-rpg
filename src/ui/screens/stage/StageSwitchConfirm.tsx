// 別のステージへ移る前に、どの続きが消えるのかを示す。最初のフォーカスは［戻る］。

import { useId, useLayoutEffect, useRef } from 'react'
import type { Area } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, STAGE, TRAINING } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { INPUT_GUARD_MS } from '../../effects/playback.ts'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import { useInputGuard } from '../../effects/useInputGuard.ts'

type Props = {
  readonly area: Area
  readonly index: number | null
  readonly mode: DisplayMode
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

export function StageSwitchConfirm({ area, index, mode, onCancel, onConfirm }: Props) {
  useDialogBack(onCancel)
  const title = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const name = index === null ? undefined : area.stages[index]?.name
  // ［スタート！］の連打で確定させない。背後の札はキーボード操作も止める。
  const guard = useInputGuard(title, false, INPUT_GUARD_MS)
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
        onCancel()
      }}
    >
      <Window className="qmodal-win">
        <h2 id={title} className="qmodal-title ruby-lines">
          <Ruby text={say(STAGE.switchTitle)} mode={mode} />
        </h2>
        <div className="msec ruby-lines text-center font-bold">
          <span className="msec-head">
            <Ruby text={say(index === null ? TRAINING.resume : STAGE.switchCurrent)} mode={mode} />
          </span>
          <p>
            <Ruby text={area.name} mode={mode} />{' '}
            {index === null ? null : <Ruby text={say(STAGE.name, { n: index + 1 })} mode={mode} />}
          </p>
          {name !== undefined ? (
            <p>
              <Ruby text={name} mode={mode} />
            </p>
          ) : null}
        </div>
        <p className="text-ui ruby-lines text-base">
          <Ruby
            text={say(index === null ? TRAINING.exitConfirm : STAGE.switchWarning)}
            mode={mode}
          />
        </p>
        <div className="sheet-actions">
          <CmdButton variant="primary" onClick={onCancel}>
            <Ruby text={say(COMMON.back)} mode={mode} />
          </CmdButton>
          <CmdButton onClick={guard(onConfirm)}>
            <Ruby text={say(STAGE.switchGo)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </dialog>
  )
}
