// 大人向けの読み込み操作。ファイルとコードのどちらも検証後に importLoaded に渡す。

import { type ChangeEvent, type Dispatch, useRef, useState } from 'react'
import { stageFileImport } from '../../db/cloudSync.ts'
import { isTooLarge, parseImportText } from '../../db/exportImport.ts'
import type { DisplayMode } from '../../game/types.ts'
import { CLOUD_RESTORE } from '../../text/cloudRestore.ts'
import { say } from '../../text/entry.ts'
import { IMPORT } from '../../text/screens.ts'
import type { AppAction, AppState } from '../state/appState.ts'
import { readyCtx } from '../state/appState.ts'
import { CloudRestore } from './CloudRestore.tsx'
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
  const [restoring, setRestoring] = useState(false)
  const [reading, setReading] = useState(false)
  const ctx = readyCtx(state)
  const disabled =
    ctx === null || state.storage === 'loading' || state.importState !== null || reading
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // 同じファイルを続けて選んでも change が起きるように
    e.target.value = ''
    if (file === undefined || ctx === null) return
    if (isTooLarge(file.size)) {
      dispatch({ type: 'importLoaded', outcome: { ok: false, reason: 'tooLarge' } })
      return
    }
    setReading(true)
    file.text().then(
      (text) => {
        setReading(false)
        const result = parseImportText(text, ctx)
        if (result.ok) stageFileImport(result.save)
        dispatch({
          type: 'importLoaded',
          outcome: result.ok
            ? { ok: true, save: result.save, runDropped: result.repairs.includes('runDropped') }
            : result,
        })
      },
      () => {
        setReading(false)
        dispatch({ type: 'importLoaded', outcome: { ok: false, reason: 'failed' } })
      },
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
        disabled={disabled}
        onClick={guard(() => input.current?.click())}
      >
        <Ruby text={say(IMPORT.button)} mode={mode} />
      </CmdButton>
      <CmdButton variant="quiet" wide disabled={disabled} onClick={guard(() => setRestoring(true))}>
        <Ruby text={say(CLOUD_RESTORE.button)} mode={mode} />
      </CmdButton>
      {restoring ? (
        <CloudRestore
          state={state}
          dispatch={dispatch}
          mode={mode}
          close={() => setRestoring(false)}
        />
      ) : null}
    </>
  )
}
