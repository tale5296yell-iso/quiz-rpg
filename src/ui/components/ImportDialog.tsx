// ファイルからの読み込みの結果（M4 の 2.7）：上書きの確かめ、エラー、完了。
// 上書きは取り返せないので、［やめる］を大きな主ボタンにし、［上書き する］は小さく下に置く（撤退の確かめと同じ形。D7）。

import type { Dispatch, ReactNode } from 'react'
import type { Balance } from '../../game/balance.ts'
import type { DisplayMode } from '../../game/types.ts'
import { CLOUD_RESTORE } from '../../text/cloudRestore.ts'
import { say } from '../../text/entry.ts'
import { COMMON, IMPORT } from '../../text/screens.ts'
import { formatSavedAt } from '../device/download.ts'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import type { AppAction, AppState, ImportError } from '../state/appState.ts'
import { importConfirmView } from '../state/storageView.ts'
import { CmdButton } from './CmdButton.tsx'
import { Ruby } from './Ruby.tsx'
import { Window } from './Window.tsx'

const ERROR_TEXT: Readonly<Record<ImportError, typeof IMPORT.failed>> = {
  failed: IMPORT.failed,
  newer: IMPORT.newer,
  tooLarge: IMPORT.tooLarge,
}

function Frame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="qmodal qmodal-top q-root">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        {children}
      </Window>
    </div>
  )
}

export function ImportDialog({
  state,
  dispatch,
  guard,
  mode,
  balance,
}: {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  readonly guard: (fn: () => void) => () => void
  readonly mode: DisplayMode
  readonly balance: Balance
}) {
  const prompt = state.importState
  useDialogBack(prompt === null ? null : () => dispatch({ type: 'importDismiss' }))
  if (prompt === null) return null
  const close = guard(() => dispatch({ type: 'importDismiss' }))

  if (prompt.kind === 'writing')
    return (
      <Frame>
        <p role="status">
          <Ruby text={say(COMMON.loading)} mode={mode} />
        </p>
      </Frame>
    )
  if (prompt.kind === 'confirm') {
    const view = importConfirmView(state, balance)
    if (view === null) return null
    return (
      <Frame>
        <h2 className="qmodal-title ruby-lines">
          <Ruby text={say(IMPORT.overwriteTitle, { name: view.name })} mode={mode} />
        </h2>
        <p className="text-ui ruby-lines text-base">
          {view.current === 'unreadable' ? (
            <Ruby text={say(IMPORT.unreadable)} mode={mode} />
          ) : (
            <Ruby
              text={say(IMPORT.now, {
                level: view.current.level,
                date: formatSavedAt(view.current.updatedAt),
              })}
              mode={mode}
            />
          )}
        </p>
        <p className="text-ui ruby-lines text-base">
          <Ruby
            text={say(IMPORT.incoming, {
              level: view.incoming.level,
              date: formatSavedAt(view.incoming.updatedAt),
            })}
            mode={mode}
          />
        </p>
        {view.older ? (
          <p className="text-ui ruby-lines font-bold text-rose-300">
            <span aria-hidden="true" className="mr-1">
              ⚠
            </span>
            <Ruby text={say(IMPORT.older)} mode={mode} />
          </p>
        ) : null}
        <CmdButton
          variant="primary"
          onClick={guard(() => dispatch({ type: 'importResolve', accept: false }))}
        >
          <Ruby text={say(IMPORT.cancel)} mode={mode} />
        </CmdButton>
        <div className="flex justify-end">
          <CmdButton
            variant="quiet"
            className="w-1/2"
            onClick={guard(() => dispatch({ type: 'importResolve', accept: true }))}
          >
            <Ruby text={say(IMPORT.overwrite)} mode={mode} />
          </CmdButton>
        </div>
      </Frame>
    )
  }

  const message =
    prompt.kind === 'error'
      ? say(ERROR_TEXT[prompt.reason])
      : prompt.kind === 'localOnly'
        ? say(CLOUD_RESTORE.localOnly)
        : say(IMPORT.done, { name: prompt.name })
  return (
    <Frame>
      <p className="text-ui ruby-lines text-lg font-bold">
        <Ruby text={message} mode={mode} />
      </p>
      <CmdButton onClick={close}>
        <Ruby text={say(COMMON.close)} mode={mode} />
      </CmdButton>
    </Frame>
  )
}
