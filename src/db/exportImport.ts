// 保存データの書き出し・読み込み（design.md 8.9・8.10、M4 の 2.7）。純粋関数。
// 1プレイヤー1ドキュメントなので、Save を包みに入れて丸ごと書き出す。読み込みは、包みを確かめてから decodeSave に通す。
// 時刻と日付の文字列は呼び出す側（画面）が作って渡す（テストが実行環境の時間帯に左右されないように）。

import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from '../game/context.ts'
import type { RepairKind } from '../game/repair.ts'
import { decodeSave } from './decode.ts'

/** 読み込むファイルの大きさの上限（全問の履歴を含む整形済みJSONを想定。読み込み前に確かめる） */
export const MAX_IMPORT_BYTES = 3 * 1024 * 1024

const EXPORT_APP = 'shitteru-quest'
const EXPORT_KIND = 'save'

export type ExportFile = {
  readonly fileName: string
  readonly text: string
}

export type ExportMeta = {
  /** 書き出した時刻（ミリ秒） */
  readonly exportedAt: number
  /** ファイル名に入れる日付（YYYYMMDD） */
  readonly dateLabel: string
}

/** ファイル名に使えない文字（Windows・macOS・iOS で困るもの）と空白を _ にする */
export function safeFileNamePart(text: string): string {
  return text.replace(/[\\/:*?"<>|\s\p{Cc}]/gu, '_')
}

export function exportSave(save: Save, meta: ExportMeta): ExportFile {
  const body = { app: EXPORT_APP, kind: EXPORT_KIND, exportedAt: meta.exportedAt, save }
  return {
    fileName: `${EXPORT_APP}-${safeFileNamePart(save.profile.name)}-${meta.dateLabel}.json`,
    text: `${JSON.stringify(body, null, 2)}\n`,
  }
}

export type ImportFailure = 'failed' | 'newer'

export type ImportResult =
  | { readonly ok: true; readonly save: Save; readonly repairs: readonly RepairKind[] }
  | { readonly ok: false; readonly reason: ImportFailure }

/** ファイルの大きさ（バイト）が上限を超えているか（読む前に確かめる） */
export function isTooLarge(bytes: number): boolean {
  return bytes > MAX_IMPORT_BYTES
}

function parseJson(text: string): unknown {
  try {
    const value: unknown = JSON.parse(text)
    return value
  } catch {
    return undefined
  }
}

/** 読み込んだファイルの中身を、検証・移行・修復を通して Save にする */
export function parseImportText(text: string, ctx: GameContext): ImportResult {
  // BOM 付きで保存し直された場合も読めるように
  const body = parseJson(text.replace(/^﻿/, ''))
  if (typeof body !== 'object' || body === null) return { ok: false, reason: 'failed' }
  if (!('app' in body) || body.app !== EXPORT_APP) return { ok: false, reason: 'failed' }
  if (!('kind' in body) || body.kind !== EXPORT_KIND) return { ok: false, reason: 'failed' }
  if (!('save' in body)) return { ok: false, reason: 'failed' }
  const decoded = decodeSave(body.save, ctx)
  if (decoded.ok) return decoded
  return { ok: false, reason: decoded.reason === 'newerVersion' ? 'newer' : 'failed' }
}
