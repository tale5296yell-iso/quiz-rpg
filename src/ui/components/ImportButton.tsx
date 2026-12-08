// ファイルから読み込むボタン（M4 の 2.7）。読む前に大きさを確かめ、中身を検証して importLoaded に渡す。

import { type ChangeEvent, type Dispatch, useRef } from 'react'
import { isTooLarge, parseImportText } from '../../db/exportImport.ts'
import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { IMPORT } from '../../text/screens.ts'
import type { AppAction, AppState } from '../state/appState.ts'
import { readyCtx } from '../state/appState.ts'
import { CmdButton } from './CmdButton.tsx'
import { Ruby } from './Ruby.tsx'

export function ImportButton({
  state,
  dispatch,
  guard,
  mode,
}: {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  readonly guard: (fn: () => void) => () => void
  readonly mode: DisplayMode
}) {
  const input = useRef<HTMLInputElement | null>(null)
  const ctx = readyCtx(state)
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // 同じファイルを続けて選んでも change が起きるように
    e.target.value = ''
    if (file === undefined || ctx === null) return
    if (isTooLarge(file.size)) {
      dispatch({ type: 'importLoaded', outcome: { ok: false, reason: 'tooLarge' } })
      return
    }
    file.text().then(
      (text) => {
        const result = parseImportText(text, ctx)
        dispatch({
          type: 'importLoaded',
          outcome: result.ok
            ? { ok: true, save: result.save, runDropped: result.repairs.includes('runDropped') }
            : result,
        })
      },
      () => dispatch({ type: 'importLoaded', outcome: { ok: false, reason: 'failed' } }),
    )
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onChange}
      />
      <CmdButton
        variant="quiet"
        wide
        disabled={ctx === null || state.storage === 'loading'}
        onClick={guard(() => input.current?.click())}
      >
        <Ruby text={say(IMPORT.button)} mode={mode} />
      </CmdButton>
    </>
  )
}
