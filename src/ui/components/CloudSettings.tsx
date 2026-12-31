import { useState, useSyncExternalStore } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { Save } from '../../data/saveSchema.ts'
import { CloudError, newCloudCode } from '../../db/cloudApi.ts'
import {
  cloudCode,
  cloudStatus,
  deleteCloud,
  disconnectCloud,
  enableCloud,
  retryCloud,
  subscribeCloud,
} from '../../db/cloudSync.ts'
import { CLOUD_SETTINGS as C } from '../../text/cloudSettings.ts'
import { say, type TextEntry } from '../../text/entry.ts'
import { COMMON, DELETE } from '../../text/screens.ts'
import { INPUT_GUARD_MS } from '../effects/playback.ts'
import { useInputGuard } from '../effects/useInputGuard.ts'
import { canBackUpToFile, cloudSettingsView } from '../view/cloudSettings.ts'
import { CmdButton } from './CmdButton.tsx'
import { Modal } from './Modal.tsx'
import { Ruby } from './Ruby.tsx'

type Panel = { kind: 'create' | 'reveal' | 'disconnect' | 'delete'; code: string }

export function CloudSettings({
  save,
  saving,
  onClose,
}: {
  readonly save: Save
  readonly saving: boolean
  readonly onClose: () => void
}) {
  const { id, profile } = save
  const status = useSyncExternalStore(
    subscribeCloud,
    () => cloudStatus(id),
    () => 'off' as const,
  )
  const code = useSyncExternalStore(
    subscribeCloud,
    () => cloudCode(id),
    () => null,
  )
  const view = cloudSettingsView(status, code !== null, saving)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [checked, setChecked] = useState(false)
  const [notice, setNotice] = useState<TextEntry | null>(null)
  const [busy, setBusy] = useState(false)
  // 別のタブで連携が変わったら、古いコードの表示や削除の確認を続けない。
  const current = panel?.kind === 'create' ? view.canStart : panel?.code === code
  const active = current && !busy ? panel : null
  const guard = useInputGuard(active?.kind ?? 'overview', busy, INPUT_GUARD_MS)
  const text = (entry: TextEntry) => <Ruby text={say(entry)} mode={profile.display} />
  const open = (next: Panel | null) => {
    setChecked(false)
    setNotice(null)
    setPanel(next)
  }
  const close = () => {
    if (busy) return
    if (active) open(null)
    else onClose()
  }
  const create = () => {
    try {
      open({ kind: 'create', code: newCloudCode() })
    } catch {
      setNotice(C.unavailable)
    }
  }
  const run = async (action: () => Promise<void> | void, success: TextEntry | null = null) => {
    if (busy) return
    setBusy(true)
    setNotice(null)
    try {
      if (cloudCode(id) !== code || cloudStatus(id) !== status) throw new Error()
      await action()
      setPanel(null)
      setNotice(success)
    } catch (error) {
      if (active?.kind === 'create' && cloudCode(id) === null) {
        // 応答だけを失った場合に備え、送ったコードは窓を閉じるまで残す。
        setNotice(error instanceof CloudError && error.status === 413 ? C.oversize : C.unconfirmed)
      } else {
        setPanel(null)
        setNotice(C.error)
      }
    } finally {
      setBusy(false)
    }
  }
  const confirm = active?.kind === 'delete' || active?.kind === 'disconnect'
  const back = confirm ? DELETE.cancel : COMMON.back
  return (
    <Modal
      key={active?.kind ?? 'overview'}
      tone="window"
      title={text(C.title)}
      onClose={close}
      closeAria={toPlainText(say(back))}
      closeLabel={text(back)}
    >
      <h3 className="text-center font-bold">
        <Ruby text={say(C.player, { name: profile.name })} mode={profile.display} />
      </h3>
      {notice && (
        <p role="status" className="notice-kid ruby-lines">
          {text(notice)}
          {notice === C.oversize && saving && canBackUpToFile(save) && text(C.fileBackup)}
        </p>
      )}
      {busy ? (
        <p role="status" className="text-center">
          {text(C.busy)}
        </p>
      ) : active === null ? (
        <>
          {view.showStatus && (
            <p role="status" className="ruby-lines text-center font-bold">
              {text(status === 'oversize' ? C.paused : C[status])}
            </p>
          )}
          {status === 'oversize' && saving && canBackUpToFile(save) && (
            <p className="ruby-lines">{text(C.fileBackup)}</p>
          )}
          {!saving && <p className="notice-kid ruby-lines">{text(C.local)}</p>}
          {status === 'conflict' && <p className="ruby-lines">{text(C.compare)}</p>}
          {view.showCompatibility && <p className="ruby-lines text-sm">{text(C.compatibility)}</p>}
          {view.canRetry && (
            <CmdButton wide onClick={guard(() => void run(() => retryCloud(save)))}>
              {text(C.retry)}
            </CmdButton>
          )}
          {(view.canStart || view.showCode) && (
            <>
              {view.canStart && (
                <div className="ruby-lines text-sm">
                  <p>{text(C.about)}</p>
                  <p>{text(C.before)}</p>
                </div>
              )}
              <div className="ruby-lines rounded-lg border border-[#d6b370]/60 bg-black/25 p-3 text-sm">
                <p>{text(C.secret)}</p>
                <p>{text(C.privacy)}</p>
                <p>{text(C.lost)}</p>
              </div>
            </>
          )}
          {view.canStart && (
            <CmdButton wide onClick={guard(create)}>
              {text(C.create)}
            </CmdButton>
          )}
          {code !== null && (
            <>
              <CmdButton wide onClick={guard(() => open({ kind: 'reveal', code }))}>
                {text(C.reveal)}
              </CmdButton>
              <CmdButton
                wide
                variant="quiet"
                disabled={!view.canDisconnect}
                onClick={guard(() => open({ kind: 'disconnect', code }))}
              >
                {text(C.disconnect)}
              </CmdButton>
              {view.canDelete && (
                <CmdButton
                  wide
                  variant="quiet"
                  onClick={guard(() => open({ kind: 'delete', code }))}
                >
                  {text(C.delete)}
                </CmdButton>
              )}
            </>
          )}
        </>
      ) : confirm ? (
        <>
          <p className="notice-kid ruby-lines">
            {text(active.kind === 'delete' ? C.deleteWarning : C.unlinkWarning)}
          </p>
          <p className="ruby-lines">
            {text(active.kind === 'delete' ? C.keepDevice : C.unlinkCode)}
          </p>
          {active.kind === 'delete' ? (
            <CmdButton
              variant="quiet"
              disabled={!view.canDelete}
              onClick={guard(() => void run(() => deleteCloud(id), C.deleted))}
            >
              {text(C.delete)}
            </CmdButton>
          ) : (
            <CmdButton
              variant="quiet"
              disabled={!view.canDisconnect}
              onClick={guard(() => void run(() => disconnectCloud(id), C.disconnected))}
            >
              {text(C.disconnect)}
            </CmdButton>
          )}
        </>
      ) : (
        <>
          <p className="ruby-lines">{text(C.record)}</p>
          <code className="select-text rounded-lg bg-black/40 p-3 text-center text-lg font-bold text-[#ffdb80] [overflow-wrap:anywhere]">
            {active.code}
          </code>
          <CmdButton
            wide
            onClick={guard(async () => {
              try {
                await navigator.clipboard.writeText(active.code)
                setNotice(C.copied)
              } catch {
                setNotice(C.copyError)
              }
            })}
          >
            {text(C.copy)}
          </CmdButton>
          {active.kind === 'create' && (
            <>
              <label className="flex min-h-14 cursor-pointer items-center justify-center gap-3">
                <input
                  type="checkbox"
                  className="size-6"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />
                {text(C.checked)}
              </label>
              <CmdButton
                wide
                variant="primary"
                disabled={!checked}
                onClick={guard(() => void run(() => enableCloud(save, active.code)))}
              >
                {text(C.enable)}
              </CmdButton>
            </>
          )}
        </>
      )}
    </Modal>
  )
}
