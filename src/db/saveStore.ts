// 保存先（design.md 8.9、M4 の 2.5・D2・D10・D12）。
// IndexedDB（Dexie）版とメモリ版を同じ形（SaveStore）で持つ。開けない・時間内に開けないときはメモリ版を返し、
// 画面は保存なしで遊ばせる。put は直列にし、そのページで最初に成功した後で persist() を1回だけ呼ぶ。

import type { SaveV1 } from '../data/saveSchema.ts'
import { createSaveDb, type SaveDb, type SaveDbDeps } from './db.ts'

/** IndexedDB を開くのを待つ上限（古い iOS Safari などで open が応答しないとき。D12） */
export const OPEN_TIMEOUT_MS = 5000

export type SaveStore = {
  readonly kind: 'indexeddb' | 'memory'
  /** 検証の前の生の値 */
  loadAll(): Promise<unknown[]>
  /** 直列に実行する。失敗は reject */
  put(save: SaveV1): Promise<void>
  close(): void
}

export type OpenOptions = SaveDbDeps & {
  readonly dbName: string
  /** 最初の保存が成功した後で1回だけ呼ぶ（navigator.storage.persist。なければ呼ばない） */
  readonly persist?: () => Promise<unknown>
  /** 別のタブで新しい版の DB が開かれたとき（DB を閉じた後で呼ぶ） */
  readonly onVersionChange?: () => void
  readonly openTimeoutMs?: number
}

/** 書き込みを直列にし、最初の成功の後で onFirstSuccess を1回だけ呼ぶ put を作る */
function serialPut(
  write: (save: SaveV1) => Promise<unknown>,
  onFirstSuccess: (() => Promise<unknown>) | undefined,
): (save: SaveV1) => Promise<void> {
  let chain: Promise<unknown> = Promise.resolve()
  let succeeded = false
  return (save) => {
    const run = chain.then(() => write(save))
    // 前の書き込みの成否に関係なく、次を書く
    chain = run.catch(() => undefined)
    return run.then(() => {
      if (succeeded) return
      succeeded = true
      onFirstSuccess?.().catch(() => undefined)
    })
  }
}

/** メモリ版（IndexedDB が使えないとき。ページを閉じると消える）。persist は呼ばない */
export function createMemoryStore(): SaveStore {
  const saves = new Map<string, SaveV1>()
  return {
    kind: 'memory',
    loadAll: () => Promise.resolve([...saves.values()]),
    put: serialPut((save) => {
      saves.set(save.id, save)
      return Promise.resolve()
    }, undefined),
    close: () => undefined,
  }
}

function dexieStore(db: SaveDb, persist: OpenOptions['persist']): SaveStore {
  return {
    kind: 'indexeddb',
    loadAll: async () => {
      const rows: unknown[] = await db.saves.toArray()
      return rows
    },
    put: serialPut((save) => db.saves.put(save), persist),
    close: () => db.dexie.close(),
  }
}

/** promise が時間内に成功すれば true。失敗・時間切れなら false */
function settlesInTime(promise: Promise<unknown>, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms)
    promise.then(
      () => {
        clearTimeout(timer)
        resolve(true)
      },
      () => {
        clearTimeout(timer)
        resolve(false)
      },
    )
  })
}

/** IndexedDB を開く。開けなければメモリ版を返す（例外は投げない） */
export async function openSaveStore(options: OpenOptions): Promise<SaveStore> {
  let db: SaveDb
  try {
    db = createSaveDb(options.dbName, {
      indexedDB: options.indexedDB,
      IDBKeyRange: options.IDBKeyRange,
    })
  } catch {
    return createMemoryStore()
  }
  // 開けて、1回読めるかを確かめる（プライベートブラウズでは open が失敗する環境がある）
  const probe = db.dexie.open().then(() => db.saves.count())
  const ok = await settlesInTime(probe, options.openTimeoutMs ?? OPEN_TIMEOUT_MS)
  if (!ok) {
    // 時間切れの後で開けても使わない（メモリ版と二重にならないように）
    db.dexie.close()
    probe.then(
      () => db.dexie.close(),
      () => undefined,
    )
    return createMemoryStore()
  }
  db.dexie.on('versionchange', () => {
    db.dexie.close()
    options.onVersionChange?.()
    return false
  })
  return dexieStore(db, options.persist)
}
