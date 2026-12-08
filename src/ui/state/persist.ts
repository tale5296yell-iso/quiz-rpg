// 何を保存先に書くかを決める（M4 の 2.2・D1）。純粋関数。App の effect が呼び、結果を store.put に渡す。
// 「players の中の SaveV1 の参照が変わったら書く」。step と reducer は、変わったときだけ新しい参照を返すので、
// 回答の確定・決着・エリアの開始と終了・設定の変更（design.md 8.9）をすべて含む。

import type { SaveV1 } from '../../data/saveSchema.ts'
import type { StorageStatus } from './appState.ts'

export type WritePlan = {
  readonly writes: readonly SaveV1[]
  /** 次の baseline（最後に処理した players） */
  readonly baseline: readonly SaveV1[] | null
}

/**
 * @param baseline 最後に処理した players（読み込み直後は null）。App が ref に持つ
 * @param failedIds 書けなかった ID（AppState の値。正はそこだけ）
 */
export function planWrites(
  baseline: readonly SaveV1[] | null,
  players: readonly SaveV1[],
  storage: StorageStatus,
  failedIds: readonly string[],
): WritePlan {
  // 保存先を読み終えるまでは、何も書かない（baseline も作らない）
  if (storage === 'loading') return { writes: [], baseline: null }
  // 読み込んだ直後の players（修復した結果を含む）は書き戻さない（D4）
  if (baseline === null) return { writes: [], baseline: players }
  if (players === baseline) return { writes: [], baseline }
  const before = new Map(baseline.map((p) => [p.id, p]))
  const writes = players.filter((p) => before.get(p.id) !== p || failedIds.includes(p.id))
  return { writes, baseline: players }
}
