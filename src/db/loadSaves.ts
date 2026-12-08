// 起動時に保存先から全員を読む（design.md 8.9、M4 の 2.2・D3・D5）。
// 検証・移行・修復を通し、読めないものは ID を数えて飛ばす（DB からは消さない）。1行が例外を投げても、ほかは読む。

import type { SaveV1 } from '../data/saveSchema.ts'
import type { GameContext } from '../game/context.ts'
import { byCreatedAt } from '../game/save.ts'
import { decodeSave, rawSaveId } from './decode.ts'
import { createMemoryStore, type SaveStore } from './saveStore.ts'

export type LoadedSaves = {
  /** 使う保存先（読めなかったときはメモリ版に替える） */
  readonly store: SaveStore
  /** 作った順 */
  readonly players: readonly SaveV1[]
  /** 読めなかったデータの ID */
  readonly skippedIds: readonly string[]
  /** 修復で run を捨てたプレイヤーの ID */
  readonly droppedRunIds: readonly string[]
}

export async function loadSaves(store: SaveStore, ctx: GameContext): Promise<LoadedSaves> {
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
  const players: SaveV1[] = []
  const skippedIds: string[] = []
  const droppedRunIds: string[] = []
  for (const raw of rows) {
    const id = rawSaveId(raw)
    let result: ReturnType<typeof decodeSave>
    try {
      result = decodeSave(raw, ctx)
    } catch {
      result = { ok: false, reason: 'invalid' }
    }
    if (!result.ok) {
      if (id !== null) skippedIds.push(id)
      continue
    }
    players.push(result.save)
    if (result.repairs.includes('runDropped')) droppedRunIds.push(result.save.id)
  }
  players.sort(byCreatedAt)
  return { store: usable, players, skippedIds, droppedRunIds }
}
