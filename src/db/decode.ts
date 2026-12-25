// 保存データの読み込み時の検証（design.md 8.9、M4 の 2.3）。純粋関数。
// 移行 → Zod（SaveSchema）→ 名前の決まり → 修復（参照切れの run の破棄、HP・MP の切り詰め）の順に通す。

import { normalizePlayerName } from '../data/playerName.ts'
import { type Save, SaveSchema } from '../data/saveSchema.ts'
import { validEffects } from '../game/battleEffects.ts'
import type { GameContext } from '../game/context.ts'
import { type RepairKind, repairSave } from '../game/repair.ts'
import { type MigrateFailure, type MigrateOptions, migrateSave } from './migrate.ts'
import { validLegacyDefeatExp } from './migrateV9.ts'

export type DecodeFailure = MigrateFailure

export type DecodeResult =
  | { readonly ok: true; readonly save: Save; readonly repairs: readonly RepairKind[] }
  | { readonly ok: false; readonly reason: DecodeFailure }

export function decodeSave(
  raw: unknown,
  ctx: GameContext,
  options: MigrateOptions = {},
): DecodeResult {
  const migrated = migrateSave(raw, options)
  if (!migrated.ok) return migrated
  const parsed = SaveSchema.safeParse(migrated.raw)
  if (!parsed.success || !validLegacyDefeatExp(parsed.data) || !validEffects(parsed.data, ctx))
    return { ok: false, reason: 'invalid' }
  // 名前は画面のメッセージに差し込むので、作成の画面と同じ決まりを満たすものだけを通す（M3 の D8）
  if (normalizePlayerName(parsed.data.profile.name) !== parsed.data.profile.name) {
    return { ok: false, reason: 'invalid' }
  }
  const { save, repairs } = repairSave(parsed.data, ctx)
  return { ok: true, save, repairs }
}

/** 生の値から ID を取り出す（読めなかったデータを数え、読み込みの確かめに使う） */
export function rawSaveId(raw: unknown): string | null {
  if (typeof raw !== 'object' || raw === null || !('id' in raw)) return null
  return typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : null
}
