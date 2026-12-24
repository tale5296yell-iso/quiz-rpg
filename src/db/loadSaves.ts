// 起動時に保存先から全員を読む（design.md 8.9、M4 の 2.2・D3・D5）。
// 検証・移行・修復を通し、読めないものは ID を数えて飛ばす（DB からは消さない）。1行が例外を投げても、ほかは読む。

import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from '../game/context.ts'
import { byCreatedAt } from '../game/save.ts'
import { decodeSave, rawSaveId } from './decode.ts'
import { type MigrateOptions, versionOf } from './migrate.ts'
import { createMemoryStore, type SaveStore } from './saveStore.ts'

export type LoadedSaves = {
  /** 使う保存先（読めなかったときはメモリ版に替える） */
  readonly store: SaveStore
  /** 作った順 */
  readonly players: readonly Save[]
  /** 読めなかったデータの ID */
  readonly skippedIds: readonly string[]
  /** 修復で run を捨てたプレイヤーの ID */
  readonly droppedRunIds: readonly string[]
}

/** 1人分を消す。失敗しても止めない */
async function removed(store: SaveStore, id: string): Promise<boolean> {
  try {
    await store.remove(id)
    return true
  } catch {
    return false
  }
}

export async function loadSaves(
  store: SaveStore,
  ctx: GameContext,
  options: MigrateOptions = {},
): Promise<LoadedSaves> {
  let rows: unknown[]
  let usable = store
  try {
    rows = await store.loadAll()
  } catch {
    // 開けたのに読めないときは、保存なしで遊ばせる
    store.close()
    usable = createMemoryStore()
    rows = []
  }
  const players: Save[] = []
  const skippedIds: string[] = []
  const droppedRunIds: string[] = []
  for (const raw of rows) {
    const id = rawSaveId(raw)
    let result: ReturnType<typeof decodeSave>
    try {
      result = decodeSave(raw, ctx, options)
    } catch {
      result = { ok: false, reason: 'invalid' }
    }
    if (!result.ok) {
      if (id === null) continue
      // 移行のない古い版（v6 以前。M19 で移行しないと決めた）は、二度と読めないので消す（いその決定 2026-12-15。
      // 残すと「読めない データが あります」が消えなかった）。消せなかったときは、これまでどおり知らせる
      const version = versionOf(raw)
      if (
        result.reason === 'noMigration' &&
        version !== null &&
        version <= 6 &&
        (await removed(usable, id))
      )
        continue
      skippedIds.push(id)
      continue
    }
    players.push(result.save)
    if (result.repairs.includes('runDropped')) droppedRunIds.push(result.save.id)
  }
  players.sort(byCreatedAt)
  return { store: usable, players, skippedIds, droppedRunIds }
}
