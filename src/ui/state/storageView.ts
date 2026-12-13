// 保存の状態から、画面に出す知らせを決める（M4 の 2.6・D11）。純粋関数。

import type { Save } from '../../data/saveSchema.ts'
import type { Balance } from '../../game/balance.ts'
import { highestCompanionLevel } from '../../game/party.ts'
import type { TextEntry } from '../../text/entry.ts'
import { STORAGE } from '../../text/screens.ts'
import type { AppState } from './appState.ts'

export type StorageNoticeView = {
  /** 子ども向けの1行 */
  readonly kid: TextEntry
  /** 大人向けの小さい行 */
  readonly adult: readonly TextEntry[]
}

/** 保存できないとき・書けなかったときの知らせ（なければ null） */
export function storageNotice(state: AppState): StorageNoticeView | null {
  switch (state.storage) {
    case 'unavailable':
      return {
        kid: STORAGE.unavailableKid,
        adult: [STORAGE.unavailableAdult, STORAGE.unavailableExport],
      }
    case 'writeFailed':
      return { kid: STORAGE.writeFailedKid, adult: [STORAGE.writeFailedAdult] }
    case 'loading':
    case 'ready':
      return null
  }
}

/**
 * 「次も ここから 遊べるよ」「冒険は 自動で セーブ されるよ」を出すか。保存できているときだけ
 * （保存できないときに出すと、子どもが安心して閉じて、進み具合を失うため。D11）
 */
export function isSaving(state: AppState): boolean {
  return state.storage === 'ready'
}

/** ページを閉じる前にブラウザの確かめを出すか（閉じると消えるプレイヤーがいるときだけ。M3 の D19 を改めた） */
export function needsUnloadGuard(state: AppState): boolean {
  return (
    (state.storage === 'unavailable' || state.storage === 'writeFailed') && state.players.length > 0
  )
}

/** 選択の画面に、読めないデータの知らせを出すか（D3） */
export function hasSkippedSaves(state: AppState): boolean {
  return state.skippedIds.length > 0
}

/**
 * タイトルの［始める］の移り先。プレイヤーがいなければ作成の画面へ。ただし、読めないデータがあれば
 * 選択の画面へ（「読めない データが あります」とファイルからの読み込みを見せるため。M4 の実装レビュー）
 */
export function startRoute(state: AppState): 'create' | 'select' {
  return state.players.length === 0 && !hasSkippedSaves(state) ? 'create' : 'select'
}

export type SaveSummary = { readonly level: number; readonly updatedAt: number }

export type ImportConfirmView = {
  readonly name: string
  /** この端末のデータ（読めないデータなら 'unreadable'） */
  readonly current: SaveSummary | 'unreadable'
  readonly incoming: SaveSummary
  /** 読み込むデータの方が古い（保存した日時が前か、Lv が低い）。「今より 前の データだよ」を出す */
  readonly older: boolean
}

/** 消す確かめに出すもの（その人の名前・Lv・最後に遊んだ日時）。確かめの間でなければ null */
export function deleteConfirmView(
  state: AppState,
  balance: Balance,
): (SaveSummary & { readonly name: string }) | null {
  const { deletion } = state
  if (deletion?.kind !== 'confirm' && deletion?.kind !== 'working') return null
  const save = state.players.find((p) => p.id === deletion.id)
  return save === undefined ? null : { name: save.profile.name, ...summary(save, balance) }
}

function summary(save: Save, balance: Balance): SaveSummary {
  return { level: highestCompanionLevel(save, balance) ?? 1, updatedAt: save.updatedAt }
}

/** 上書きの確かめに出すもの（M4 の 2.7） */
export function importConfirmView(state: AppState, balance: Balance): ImportConfirmView | null {
  const prompt = state.importState
  if (prompt === null || prompt.kind !== 'confirm') return null
  const incoming = summary(prompt.incoming, balance)
  const current = prompt.current === 'unreadable' ? 'unreadable' : summary(prompt.current, balance)
  const older =
    current !== 'unreadable' &&
    (incoming.updatedAt < current.updatedAt || incoming.level < current.level)
  return { name: prompt.incoming.profile.name, current, incoming, older }
}
