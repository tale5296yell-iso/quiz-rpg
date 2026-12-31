import { useId, useLayoutEffect, useRef, useState } from 'react'
import { stageCloudRestore, stageLocalRestore } from '../../db/cloudSync.ts'
import { CLOUD_RESTORE as TEXT } from '../../text/cloudRestore.ts'
import { say } from '../../text/entry.ts'
import { COMMON, IMPORT } from '../../text/screens.ts'
import { formatSavedAt } from '../device/download.ts'
import { previewRestore, type RestorePreview } from '../effects/cloudRestore.ts'
import { INPUT_GUARD_MS } from '../effects/playback.ts'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { useInputGuard } from '../effects/useInputGuard.ts'
import type { ScreenProps } from '../screens/shared.ts'
import { readyCtx } from '../state/appState.ts'
import { CmdButton } from './CmdButton.tsx'
import { Ruby } from './Ruby.tsx'
import { Window } from './Window.tsx'

type Props = Omit<ScreenProps, 'guard'> & { readonly close: () => void }

export function CloudRestore({ state, dispatch, mode, close }: Props) {
  const title = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<RestorePreview | { kind: 'input' | 'loading' }>({
    kind: 'input',
  })
  const ctx = readyCtx(state)
  const guard = useInputGuard(step.kind, false, INPUT_GUARD_MS)
  useDialogBack(close)
  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])

  const check = async () => {
    if (!ctx || state.storage !== 'ready' || !input.current) return
    const raw = input.current.value
    setStep({ kind: 'loading' })
    setStep(await previewRestore(raw, ctx))
  }
  const restore = () => {
    if (state.storage !== 'ready' || step.kind !== 'preview') return
    if (step.localOnly) stageLocalRestore(step.outcome.save)
    else stageCloudRestore(step.outcome.save, step.code, step.revision)
    dispatch({ type: 'importLoaded', outcome: step.outcome })
    close()
  }
  return (
    <dialog
      ref={dialog}
      className="qmodal"
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <Window className="qmodal-win">
        <h2 id={title} className="qmodal-title">
          <Ruby text={say(TEXT.button)} mode={mode} />
        </h2>
        {state.storage !== 'ready' ? (
          <p role="alert" className="ruby-lines">
            <Ruby text={say(TEXT.local)} mode={mode} />
          </p>
        ) : step.kind === 'preview' ? (
          <>
            <p role="status" className="font-bold">
              <Ruby text={say(TEXT.player, { name: step.outcome.save.profile.name })} mode={mode} />
            </p>
            <p className="ruby-lines">
              <Ruby
                text={say(TEXT.detail, {
                  level: step.level,
                  date: formatSavedAt(step.outcome.save.updatedAt),
                })}
                mode={mode}
              />
            </p>
            <p className="ruby-lines">
              <Ruby text={say(step.localOnly ? TEXT.stopLink : TEXT.link)} mode={mode} />
            </p>
            <CmdButton wide onClick={guard(restore)}>
              <Ruby text={say(step.localOnly ? TEXT.restoreHere : TEXT.restore)} mode={mode} />
            </CmdButton>
          </>
        ) : (
          <>
            <p className="ruby-lines">
              <Ruby text={say(TEXT.secret)} mode={mode} />
            </p>
            <label className="flex flex-col gap-1">
              <Ruby text={say(TEXT.code)} mode={mode} />
              <input
                ref={input}
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="create-input min-w-0"
                disabled={step.kind === 'loading'}
              />
            </label>
            {step.kind === 'error' ? (
              <p role="alert" className="ruby-lines font-bold">
                <Ruby
                  text={say(step.reason === 'newer' ? IMPORT.newer : TEXT[step.reason])}
                  mode={mode}
                />
              </p>
            ) : null}
            <CmdButton wide disabled={step.kind === 'loading'} onClick={guard(check)}>
              <Ruby text={say(step.kind === 'loading' ? COMMON.loading : TEXT.check)} mode={mode} />
            </CmdButton>
          </>
        )}
        <CmdButton wide variant="quiet" onClick={close}>
          <Ruby text={say(IMPORT.cancel)} mode={mode} />
        </CmdButton>
      </Window>
    </dialog>
  )
}
