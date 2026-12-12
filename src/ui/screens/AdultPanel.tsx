// 隠しパネル「おとなむけ せってい」（M3 の 2.8・2.9・D27・D28）。大人向けなので、文言はふりがな記法を使わない。
// ★の先出し、問題の ID の表示、チュートリアルを見た記録のリセット、プレイテストの記録（集計・コピー・消去）。

import { type Dispatch, useState } from 'react'
import type { Balance } from '../../game/balance.ts'
import { ADMIN } from '../../text/admin.ts'
import { ConfirmDialog, Modal } from '../components/Modal.tsx'
import type { DeviceSettings } from '../device/deviceSettings.ts'
import { type PlayerLog, summarizeLog } from '../playtest/log.ts'
import { formatLogTime } from '../playtest/storage.ts'
import type { AppAction, AppState } from '../state/appState.ts'

type Confirm =
  | { readonly kind: 'reset'; readonly playerId: string; readonly name: string }
  | { readonly kind: 'delete'; readonly playerId: string; readonly name: string }
  | { readonly kind: 'deleteAll' }

function Toggle({
  label,
  value,
  onChange,
}: {
  readonly label: string
  readonly value: boolean
  readonly onChange: (value: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`min-h-14 rounded-xl border-2 font-bold ${value === v ? 'border-emerald-600 bg-emerald-50' : 'border-stone-300 bg-white'}`}
          >
            {value === v ? '〇 ' : ''}
            {v ? ADMIN.on : ADMIN.off}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 集計（形の古い記録で失敗しても、パネルを落とさず、消去はできるようにする） */
function safeSummary(log: PlayerLog): string | null {
  try {
    return summarizeLog(log, formatLogTime)
  } catch {
    return null
  }
}

export type AdultPanelProps = {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  readonly onClose: () => void
  /** コンテンツを読み込む前は null（確率の欄を出さない） */
  readonly balance: Balance | null
}

/** 呼び笛の確率の文（M20 の D3）。数は BALANCE から作り、文に直書きしない */
export function whistleOddsText(balance: Balance): string {
  const w = balance.whistle
  const share = w.rareWeight * 2 === w.zakoWeight ? '半分' : `${w.rareWeight}/${w.zakoWeight}`
  return ADMIN.whistleOdds(Math.round(w.bossChance * 1000) / 10, w.pityLimit, share)
}

export function AdultPanel({ state, dispatch, onClose, balance }: AdultPanelProps) {
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [selectedLog, setSelectedLog] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const setDevice = (patch: Partial<DeviceSettings>) =>
    dispatch({ type: 'setDevice', device: { ...state.device, ...patch } })
  const logs = Object.values(state.playtestLog.players).sort((a, b) => a.createdAt - b.createdAt)
  const shownLog = logs.find((l) => l.id === selectedLog) ?? logs[0]
  const summary = shownLog === undefined ? null : safeSummary(shownLog)

  const copy = async () => {
    if (summary === null) return
    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
    } catch {
      // クリップボードが使えないときは、集計の欄を長押しで選んでコピーしてもらう
      setCopied(false)
    }
  }

  const doConfirm = () => {
    if (confirm === null) return
    if (confirm.kind === 'reset') dispatch({ type: 'resetTutorial', playerId: confirm.playerId })
    if (confirm.kind === 'delete') dispatch({ type: 'clearLog', playerId: confirm.playerId })
    if (confirm.kind === 'deleteAll') dispatch({ type: 'clearLog', playerId: 'all' })
    setConfirm(null)
  }

  return (
    <Modal title={ADMIN.heading} onClose={onClose} closeLabel={ADMIN.close}>
      <Toggle
        label={ADMIN.starPreview}
        value={state.device.starPreview}
        onChange={(v) => setDevice({ starPreview: v })}
      />
      <Toggle
        label={ADMIN.showQuestionId}
        value={state.device.showQuestionId}
        onChange={(v) => setDevice({ showQuestionId: v })}
      />

      {balance !== null ? (
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">{ADMIN.whistleHeading}</h3>
          <p className="text-sm">{whistleOddsText(balance)}</p>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <h3 className="font-bold">{ADMIN.resetTutorialHeading}</h3>
        {state.players.length === 0 ? <p className="text-sm">{ADMIN.noPlayers}</p> : null}
        {state.players.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2">
            <span>{p.profile.name}</span>
            {p.run !== null ? (
              <span className="text-xs text-stone-500">{ADMIN.resetTutorialBusy}</span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirm({ kind: 'reset', playerId: p.id, name: p.profile.name })}
                className="min-h-14 rounded-xl border-2 border-stone-300 bg-white px-4 font-bold"
              >
                {ADMIN.resetTutorial}
              </button>
            )}
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="font-bold">{ADMIN.logHeading}</h3>
        {logs.length === 0 ? <p className="text-sm">{ADMIN.logEmpty}</p> : null}
        {logs.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {logs.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={shownLog?.id === l.id}
                onClick={() => {
                  setSelectedLog(l.id)
                  setCopied(false)
                }}
                className={`min-h-14 rounded-xl border-2 px-3 ${shownLog?.id === l.id ? 'border-emerald-600 bg-emerald-50 font-bold' : 'border-stone-300 bg-white'}`}
              >
                {shownLog?.id === l.id ? '〇 ' : ''}
                {l.name}
              </button>
            ))}
          </div>
        ) : null}
        {shownLog !== undefined && summary === null ? (
          <>
            <p className="text-sm text-rose-700">{ADMIN.logBroken}</p>
            <button
              type="button"
              onClick={() => setConfirm({ kind: 'deleteAll' })}
              className="min-h-14 rounded-xl border-2 border-rose-300 bg-white text-sm text-rose-700"
            >
              {ADMIN.logDeleteAll}
            </button>
          </>
        ) : null}
        {shownLog !== undefined && summary !== null ? (
          <>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-2 text-xs select-text">
              {summary}
            </pre>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="min-h-14 rounded-xl bg-emerald-600 font-bold text-white"
              >
                {copied ? `〇 ${ADMIN.logCopied}` : ADMIN.logCopy}
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirm({ kind: 'delete', playerId: shownLog.id, name: shownLog.name })
                }
                className="min-h-14 rounded-xl border-2 border-rose-300 bg-white font-bold text-rose-700"
              >
                {ADMIN.logDelete}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setConfirm({ kind: 'deleteAll' })}
              className="min-h-14 rounded-xl border-2 border-rose-300 bg-white text-sm text-rose-700"
            >
              {ADMIN.logDeleteAll}
            </button>
          </>
        ) : null}
      </section>

      {confirm !== null ? (
        <ConfirmDialog
          message={
            confirm.kind === 'reset'
              ? ADMIN.resetTutorialConfirm(confirm.name)
              : confirm.kind === 'delete'
                ? ADMIN.logDeleteConfirm(confirm.name)
                : ADMIN.logDeleteAllConfirm
          }
          yes={ADMIN.yes}
          no={ADMIN.no}
          onYes={doConfirm}
          onNo={() => setConfirm(null)}
        />
      ) : null}
    </Modal>
  )
}
