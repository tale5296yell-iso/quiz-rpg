// 保存先（design.md 8.9、M4 の 2.5・D2・D10・D12）。
// IndexedDB（Dexie）版とメモリ版を同じ形（SaveStore）で持つ。開けない・時間内に開けないときはメモリ版を返し、
// 画面は保存なしで遊ばせる。put は直列にし、そのページで最初に成功した後で persist() を1回だけ呼ぶ。

import type { Save } from '../data/saveSchema.ts'
import { createSaveDb, type SaveDb, type SaveDbDeps } from './db.ts'

/** IndexedDB を開くのを待つ上限（古い iOS Safari などで open が応答しないとき。D12） */
export const OPEN_TIMEOUT_MS = 5000

/**
 * 1回の書き込み（書く → 接続が切れていたら開き直す → 書き直す）を待つ上限（M6 の D7）。
 * 開き直しの open が応答しないと、知らせも出ないまま後の書き込みがすべて止まるので、時間で打ち切って失敗にする
 */
export const WRITE_TIMEOUT_MS = 10_000

/** 書き込みの時間切れのエラーの名前（開き直しの対象にしない） */
export const SAVE_TIMEOUT_ERROR = 'SaveTimeoutError'

/** promise が時間内に終わらなければ、SAVE_TIMEOUT_ERROR で reject する */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error('保存が時間内に終わりませんでした')
      error.name = SAVE_TIMEOUT_ERROR
      reject(error)
    }, ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

export type SaveStore = {
  readonly kind: 'indexeddb' | 'memory'
  /** 検証の前の生の値 */
  loadAll(): Promise<unknown[]>
  /** 直列に実行する。失敗は reject */
  put(save: Save, beforeWrite?: () => void): Promise<void>
  /** 1人分を消す（put と同じ列に並ぶ。元に戻せない）。失敗は reject */
  remove(id: string): Promise<void>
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

/** 書き込みと削除を1つの列に並べ、最初の保存の成功の後で onFirstSuccess を1回だけ呼ぶ */
function serialWrites(
  write: (save: Save, beforeWrite?: () => void) => Promise<unknown>,
  erase: (id: string) => Promise<unknown>,
  onFirstSuccess: (() => Promise<unknown>) | undefined,
): Pick<SaveStore, 'put' | 'remove'> {
  let chain: Promise<unknown> = Promise.resolve()
  let succeeded = false
  const enqueue = (work: () => Promise<unknown>): Promise<unknown> => {
    const run = chain.then(work)
    // 前の書き込みの成否に関係なく、次を書く
    chain = run.catch(() => undefined)
    return run
  }
  return {
    put: (save, beforeWrite) =>
      enqueue(() => write(save, beforeWrite)).then(() => {
        if (succeeded) return
        succeeded = true
        onFirstSuccess?.().catch(() => undefined)
      }),
    remove: (id) => enqueue(() => erase(id)).then(() => undefined),
  }
}

/** メモリ版（IndexedDB が使えないとき。ページを閉じると消える）。persist は呼ばない */
export function createMemoryStore(): SaveStore {
  const saves = new Map<string, Save>()
  return {
    kind: 'memory',
    loadAll: () => Promise.resolve([...saves.values()]),
    ...serialWrites(
      (save) => {
        saves.set(save.id, save)
        return Promise.resolve()
      },
      (id) => {
        saves.delete(id)
        return Promise.resolve()
      },
      undefined,
    ),
    close: () => undefined,
  }
}

/**
 * 接続が切れたときに出るエラーの名前（M6 の D7）。Safari の「Connection to Indexed Database server lost」は、
 * 要求の失敗として UnknownError で返る（取引が先に中断されると AbortError の inner に入る）。
 * Dexie が自分で開き直すのは、取引の作成の InvalidStateError と onclose だけなので、put の失敗はここで扱う。
 * 容量不足（QuotaExceededError）などは、開き直しても直らないので含めない
 */
export const RECONNECTABLE_ERRORS: readonly string[] = [
  'UnknownError',
  'InvalidStateError',
  'DatabaseClosedError',
]

function errorName(value: unknown): string | null {
  return value instanceof Error ? value.name : null
}

/** 開き直せば書けるかもしれないエラーか（そのものか、AbortError などの inner が RECONNECTABLE_ERRORS） */
export function isReconnectable(error: unknown): boolean {
  const name = errorName(error)
  if (name !== null && RECONNECTABLE_ERRORS.includes(name)) return true
  const inner = error instanceof Error && 'inner' in error ? error.inner : null
  const innerName = errorName(inner)
  return innerName !== null && RECONNECTABLE_ERRORS.includes(innerName)
}

/**
 * 書き込みが接続の切れで失敗したら、開き直して1回だけ書き直す（M6 の D7）。
 * 保存は1ドキュメント全体を書くので、1回書ければ、失敗の間の進み具合も戻る。
 * canReconnect が false のとき（別のタブで新しい版が開かれて自分で閉じた後など）は書き直さない。
 * 全体を timeoutMs で打ち切る。時間切れの後に開き直しが遅れて終わっても、その古い save は書き直さない
 * （列が次の新しい save へ進んだ後で、古い save が上書きして巻き戻らないように。エンジニア役の再レビューの推奨1）
 */
export function withReconnect<T>(
  write: (value: T, signal: AbortSignal) => Promise<unknown>,
  reconnect: () => Promise<unknown>,
  canReconnect: () => boolean,
  timeoutMs: number,
): (value: T) => Promise<unknown> {
  return (value) => {
    const controller = new AbortController()
    const { signal } = controller
    const attempt = (async () => {
      try {
        return await write(value, signal)
      } catch (error) {
        if (signal.aborted || !canReconnect() || !isReconnectable(error)) throw error
        await reconnect()
        if (signal.aborted || !canReconnect()) throw error
        return await write(value, signal)
      }
    })()
    return withTimeout(attempt, timeoutMs).catch((error: unknown) => {
      if (error instanceof Error && error.name === SAVE_TIMEOUT_ERROR) controller.abort()
      throw error
    })
  }
}

function dexieStore(
  db: SaveDb,
  persist: OpenOptions['persist'],
  closedOnPurpose: () => boolean,
  markClosed: () => void,
): SaveStore {
  const reconnecting = <T>(work: (value: T, signal: AbortSignal) => Promise<unknown>) =>
    withReconnect(
      work,
      async () => {
        db.dexie.close({ disableAutoOpen: false })
        await db.dexie.open()
      },
      () => !closedOnPurpose(),
      WRITE_TIMEOUT_MS,
    )
  // 別のタブが読み込み後に更新した記録は、取込や削除でも巻き戻さない。
  // 生データで比較し、旧版の移行・修復結果を別タブの変更と取り違えない。
  const expected = new Map<string, string>()
  const change = reconnecting(
    async (
      { id, save, beforeWrite }: { id: string; save?: Save; beforeWrite?: () => void },
      signal,
    ) => {
      await db.dexie.transaction('rw', db.saves, async (tx) => {
        // 別の接続待ちで時間切れになった書き込みや削除を、後から実行しない。
        signal.throwIfAborted()
        signal.addEventListener('abort', () => tx.abort(), { once: true })
        const stored = await db.saves.get(id)
        signal.throwIfAborted()
        if (JSON.stringify(stored) !== expected.get(id))
          throw new Error('別の画面で記録が変わりました')
        beforeWrite?.()
        if (save) await db.saves.put(save)
        else await db.saves.delete(id)
      })
      if (save) expected.set(id, JSON.stringify(save))
      else expected.delete(id)
    },
  )
  return {
    kind: 'indexeddb',
    loadAll: async () => {
      const rows = await db.saves.toArray()
      expected.clear()
      for (const row of rows) expected.set(row.id, JSON.stringify(row))
      return rows
    },
    ...serialWrites(
      (save, beforeWrite) => change({ id: save.id, save, beforeWrite }),
      (id) => change({ id }),
      persist,
    ),
    close: () => {
      markClosed()
      db.dexie.close()
    },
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
  // 自分で閉じた後（別のタブの新しい版・close()）は、書き込みの失敗で開き直さない（相手のタブの版の上げを妨げないように）
  let closedOnPurpose = false
  const markClosed = () => {
    closedOnPurpose = true
  }
  db.dexie.on('versionchange', () => {
    markClosed()
    db.dexie.close()
    options.onVersionChange?.()
    return false
  })
  return dexieStore(db, options.persist, () => closedOnPurpose, markClosed)
}
