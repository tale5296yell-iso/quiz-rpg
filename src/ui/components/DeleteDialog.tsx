// セーブデータを消す窓（いその要望 2026-12-14）：消す人を選ぶ → 確かめる → 終わり。
// 消すと元に戻せないので、［やめる］を大きな主ボタンにし、［消す］は小さく下に置く（上書きの確かめと同じ形）。

import type { Dispatch, ReactNode } from 'react'
import type { Balance } from '../../game/balance.ts'
import { highestCompanionLevel } from '../../game/party.ts'
import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { COMMON, DELETE } from '../../text/screens.ts'
import { formatSavedAt } from '../device/download.ts'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import type { AppAction, AppState } from '../state/appState.ts'
import { deleteConfirmView } from '../state/storageView.ts'
import { CmdButton } from './CmdButton.tsx'
import { Emblem } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'
import { Window } from './Window.tsx'

function Frame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="qmodal qmodal-top q-root">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        {children}
      </Window>
    </div>
  )
}

export function DeleteDialog({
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
  const { deletion } = state
  useDialogBack(deletion === null ? null : () => dispatch({ type: 'deleteClose' }))
  if (deletion === null) return null
  const close = guard(() => dispatch({ type: 'deleteClose' }))

  if (deletion.kind === 'choose') {
    return (
      <Frame>
        <h2 className="qmodal-title ruby-lines">
          <Ruby text={say(DELETE.chooseTitle)} mode={mode} />
        </h2>
        <ul className="sel-list del-list">
          {state.players.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                className="cbtn sel-row"
                onClick={guard(() => dispatch({ type: 'deleteChoose', id: player.id }))}
              >
                <Emblem />
                <span className="sel-name">{player.profile.name}</span>
                <span className="sel-meta">
                  <span className="sel-lv">
                    <Ruby
                      text={say(COMMON.level, {
                        level: highestCompanionLevel(player, balance) ?? 1,
                      })}
                      mode={mode}
                    />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <CmdButton variant="primary" onClick={close}>
          <Ruby text={say(DELETE.cancel)} mode={mode} />
        </CmdButton>
      </Frame>
    )
  }

  if (deletion.kind === 'confirm' || deletion.kind === 'working') {
    const view = deleteConfirmView(state, balance)
    if (view === null) return null
    const working = deletion.kind === 'working'
    return (
      <Frame>
        <h2 className="qmodal-title ruby-lines">
          <Ruby text={say(DELETE.confirmTitle, { name: view.name })} mode={mode} />
        </h2>
        <p className="text-ui ruby-lines text-base">
          <Ruby
            text={say(DELETE.detail, { level: view.level, date: formatSavedAt(view.updatedAt) })}
            mode={mode}
          />
        </p>
        <p className="text-ui ruby-lines font-bold text-rose-300">
          <span aria-hidden="true" className="mr-1">
            ⚠
          </span>
          <Ruby text={say(DELETE.warn)} mode={mode} />
        </p>
        <CmdButton variant="primary" disabled={working} onClick={close}>
          <Ruby text={say(DELETE.cancel)} mode={mode} />
        </CmdButton>
        <div className="flex justify-end">
          <CmdButton
            variant="quiet"
            className="w-1/2"
            disabled={working}
            onClick={guard(() => dispatch({ type: 'deleteAccept' }))}
          >
            <Ruby text={say(DELETE.yes)} mode={mode} />
          </CmdButton>
        </div>
      </Frame>
    )
  }

  return (
    <Frame>
      <p className="text-ui ruby-lines text-lg font-bold">
        <Ruby
          text={
            deletion.kind === 'done'
              ? say(DELETE.done, { name: deletion.name })
              : say(DELETE.failed)
          }
          mode={mode}
        />
      </p>
      <CmdButton onClick={close}>
        <Ruby text={say(COMMON.close)} mode={mode} />
      </CmdButton>
    </Frame>
  )
}
