// 保存先のテスト（M4 の C1・C2・C6〜C8）。テストごとに fake-indexeddb の IDBFactory を作る（global を汚さない）。

import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { describe, expect, it, vi } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { choose, enter, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { createSaveDb } from './db.ts'
import { decodeSave, rawSaveId } from './decode.ts'
import {
  createMemoryStore,
  isReconnectable,
  type OpenOptions,
  openSaveStore,
  SAVE_TIMEOUT_ERROR,
  WRITE_TIMEOUT_MS,
  withReconnect,
  withTimeout,
} from './saveStore.ts'

const ctx = fixtureContext('full')
const DB = 'test-saves'

function withId(save: Save, id: string, now = 0): Save {
  return { ...save, id, updatedAt: now }
}

function inBattle(id: string): Save {
  const started = enter(veteran(30), ctx, 5)
  return withId(choose(started, ctx), id)
}

function counter() {
  let calls = 0
  return {
    persist: () => {
      calls++
      return Promise.resolve(true)
    },
    get calls() {
      return calls
    },
  }
}

function options(factory: IDBFactory, extra: Partial<OpenOptions> = {}): OpenOptions {
  return { dbName: DB, indexedDB: factory, IDBKeyRange, ...extra }
}

describe('openSaveStore（IndexedDB）', () => {
  it('保存して読み込むと、元と同じ値に戻る（戦闘の途中も）', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(options(factory))
    expect(store.kind).toBe('indexeddb')
    const save = inBattle('a')
    await store.put(save)
    store.close()

    const reopened = await openSaveStore(options(factory))
    const rows = await reopened.loadAll()
    expect(rows).toHaveLength(1)
    expect(decodeSave(rows[0], ctx)).toEqual({ ok: true, save, repairs: [] })
    reopened.close()
  })

  it('時間切れの取込は連携を外さず、遅れて書き込むこともない', async () => {
    const store = await openSaveStore(options(new IDBFactory()))
    const original = inBattle('a')
    await store.put(original)
    const before = vi.fn()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const pending = store.put(withId(veteran(5), 'a'), before)
      const failed = expect(pending).rejects.toMatchObject({ name: SAVE_TIMEOUT_ERROR })
      await Promise.resolve()
      vi.advanceTimersByTime(WRITE_TIMEOUT_MS)
      await failed
    } finally {
      vi.useRealTimers()
    }
    expect(await store.loadAll()).toEqual([original])
    expect(before).not.toHaveBeenCalled()
    await store.put(withId(veteran(6), 'a'))
    store.close()
  })

  it('複数のプレイヤーを持てる。同じ ID の put は上書き', async () => {
    const store = await openSaveStore(options(new IDBFactory()))
    await store.put(withId(veteran(0), 'a', 1))
    await store.put(withId(veteran(5), 'b', 2))
    await store.put(withId(veteran(9), 'a', 3))
    const rows = await store.loadAll()
    expect(rows).toHaveLength(2)
    const a = rows.find((r) => rawSaveId(r) === 'a')
    expect(a).toMatchObject({ id: 'a', updatedAt: 3, progress: { companions: [{ exp: 9 }] } })
    store.close()
  })

  it('remove は1人分だけを消す。待っている put の後に並び、開き直しても戻らない', async () => {
    const factory = new IDBFactory()
    const store = await openSaveStore(options(factory))
    void store.put(withId(veteran(0), 'a', 1))
    void store.put(withId(veteran(5), 'b', 2))
    await store.remove('a')
    await store.remove('いない')
    store.close()
    const reopened = await openSaveStore(options(factory))
    expect((await reopened.loadAll()).map(rawSaveId)).toEqual(['b'])
    reopened.close()
  })

  it('連続した put は、待たずに呼んでも順番どおりに残る', async () => {
    const store = await openSaveStore(options(new IDBFactory()))
    const writes = [1, 2, 3, 4, 5].map((n) => store.put(withId(veteran(n), 'a', n)))
    await Promise.all(writes)
    expect(await store.loadAll()).toMatchObject([
      { updatedAt: 5, progress: { companions: [{ exp: 5 }] } },
    ])
    store.close()
  })

  it('検証に落ちるデータは、読み込んだ後も DB に残ったまま（上書きされない）', async () => {
    const factory = new IDBFactory()
    const raw = { ...withId(veteran(0), 'broken'), schemaVersion: 99 }
    const direct = createSaveDb(DB, { indexedDB: factory, IDBKeyRange })
    await direct.dexie.table<unknown, string>('saves').put(raw)
    direct.dexie.close()

    const store = await openSaveStore(options(factory))
    const rows = await store.loadAll()
    expect(rows.map((r) => decodeSave(r, ctx))).toEqual([{ ok: false, reason: 'newerVersion' }])
    await store.put(withId(veteran(0), 'other'))
    store.close()

    const check = createSaveDb(DB, { indexedDB: factory, IDBKeyRange })
    expect(await check.saves.get('broken')).toEqual(raw)
    check.dexie.close()
  })

  it('persist() は、何回 put しても最初の成功の後で1回だけ呼ぶ', async () => {
    const count = counter()
    const store = await openSaveStore(options(new IDBFactory(), { persist: count.persist }))
    expect(count.calls).toBe(0)
    await store.put(withId(veteran(0), 'a'))
    await store.put(withId(veteran(1), 'a'))
    await store.put(withId(veteran(2), 'b'))
    expect(count.calls).toBe(1)
    store.close()
  })

  it('put が失敗したら reject し、persist() は呼ばない。次の put は前の失敗に関係なく試す', async () => {
    const count = counter()
    const store = await openSaveStore(options(new IDBFactory(), { persist: count.persist }))
    store.close()
    // 自分で閉じた後は開き直さない（M6 の D7。開き直せば fake-indexeddb では書けてしまうので、reject が開き直さなかった証拠）
    await expect(store.put(withId(veteran(0), 'a'))).rejects.toMatchObject({
      name: 'DatabaseClosedError',
    })
    await expect(store.put(withId(veteran(0), 'a'))).rejects.toThrow()
    expect(count.calls).toBe(0)
  })

  it('別の接続が新しい版で開くと、DB を閉じて onVersionChange を呼ぶ', async () => {
    const factory = new IDBFactory()
    let changed = 0
    const store = await openSaveStore(
      options(factory, {
        onVersionChange: () => {
          changed++
        },
      }),
    )
    const newer = createSaveDb(DB, { indexedDB: factory, IDBKeyRange })
    newer.dexie.version(2).stores({ saves: 'id', extra: 'id' })
    await newer.dexie.open()
    expect(changed).toBe(1)
    // 新しい版で閉じた後は開き直さない（M6 の D7。開き直そうとすれば、古い版の open の VersionError になる）
    await expect(store.put(withId(veteran(0), 'a'))).rejects.toMatchObject({
      name: 'DatabaseClosedError',
    })
    newer.dexie.close()
  })
})

describe('openSaveStore（開けないとき）', () => {
  it('open が失敗する環境では、メモリ版になる', async () => {
    const failing = {
      open: () => {
        throw new Error('IndexedDB は使えません')
      },
    }
    const count = counter()
    const store = await openSaveStore({ dbName: DB, indexedDB: failing, persist: count.persist })
    expect(store.kind).toBe('memory')
    await store.put(withId(veteran(3), 'a'))
    expect(await store.loadAll()).toMatchObject([
      { id: 'a', progress: { companions: [{ exp: 3 }] } },
    ])
    expect(count.calls).toBe(0)
  })

  it('open が応答しないときは、時間切れでメモリ版になる', async () => {
    const hanging = { open: () => ({}) }
    const count = counter()
    const store = await openSaveStore({
      dbName: DB,
      indexedDB: hanging,
      openTimeoutMs: 20,
      persist: count.persist,
    })
    expect(store.kind).toBe('memory')
    await store.put(withId(veteran(4), 'a'))
    expect(await store.loadAll()).toMatchObject([
      { id: 'a', progress: { companions: [{ exp: 4 }] } },
    ])
    expect(count.calls).toBe(0)
  })
})

describe('createMemoryStore', () => {
  it('同じ ID は上書きし、loadAll で全員を返す', async () => {
    const store = createMemoryStore()
    await store.put(withId(veteran(0), 'a'))
    await store.put(withId(veteran(1), 'b'))
    await store.put(withId(veteran(2), 'a'))
    const rows = await store.loadAll()
    expect(rows).toHaveLength(2)
    expect(rows).toContainEqual(withId(veteran(2), 'a'))
    await store.remove('a')
    expect(await store.loadAll()).toHaveLength(1)
  })
})

describe('接続が切れたときの書き直し（M6 の D7）', () => {
  function named(name: string, inner?: unknown): Error {
    const error = new Error(name)
    error.name = name
    return inner === undefined ? error : Object.assign(error, { inner })
  }

  it('接続の切れのエラーを見分ける（そのものか、AbortError の inner）', () => {
    expect(isReconnectable(named('UnknownError'))).toBe(true)
    expect(isReconnectable(named('InvalidStateError'))).toBe(true)
    expect(isReconnectable(named('DatabaseClosedError'))).toBe(true)
    expect(isReconnectable(named('AbortError', named('UnknownError')))).toBe(true)
    // 開き直しても直らないもの
    expect(isReconnectable(named('QuotaExceededError'))).toBe(false)
    expect(isReconnectable(named('AbortError', named('QuotaExceededError')))).toBe(false)
    expect(isReconnectable(named('AbortError'))).toBe(false)
    expect(isReconnectable('UnknownError')).toBe(false)
  })

  function harness(failures: readonly Error[], canReconnect = true) {
    const queue = [...failures]
    const written: Save[] = []
    let reconnects = 0
    const put = withReconnect(
      (save: Save) => {
        const failure = queue.shift()
        if (failure !== undefined) return Promise.reject(failure)
        written.push(save)
        return Promise.resolve()
      },
      () => {
        reconnects++
        return Promise.resolve()
      },
      () => canReconnect,
      WRITE_TIMEOUT_MS,
    )
    return {
      put,
      written,
      get reconnects() {
        return reconnects
      },
    }
  }

  it('接続が切れて失敗したら、開き直して1回だけ書き直す', async () => {
    const h = harness([named('AbortError', named('UnknownError'))])
    const save = withId(veteran(0), 'a')
    await h.put(save)
    expect(h.reconnects).toBe(1)
    expect(h.written).toEqual([save])
  })

  it('書き直しも失敗したら reject する（2回目は開き直さない）', async () => {
    const h = harness([named('UnknownError'), named('UnknownError')])
    await expect(h.put(withId(veteran(0), 'a'))).rejects.toThrow('UnknownError')
    expect(h.reconnects).toBe(1)
    expect(h.written).toEqual([])
  })

  it('容量不足などは開き直さずに reject する', async () => {
    const h = harness([named('QuotaExceededError')])
    await expect(h.put(withId(veteran(0), 'a'))).rejects.toThrow('QuotaExceededError')
    expect(h.reconnects).toBe(0)
  })

  it('自分で閉じた後（別のタブの新しい版など）は、開き直さない', async () => {
    const h = harness([named('DatabaseClosedError')], false)
    await expect(h.put(withId(veteran(0), 'a'))).rejects.toThrow('DatabaseClosedError')
    expect(h.reconnects).toBe(0)
  })
})

describe('書き込みの時間の上限（M6 の D7。エンジニア役の実装レビューの必須1・再レビューの推奨1）', () => {
  function lost(): Error {
    const error = new Error('lost')
    error.name = 'UnknownError'
    return error
  }

  it('開き直しの open が応答しないとき、時間切れで reject する（時間切れは開き直しの対象にしない）', async () => {
    vi.useFakeTimers()
    try {
      let reconnects = 0
      const put = withReconnect(
        () => Promise.reject(lost()),
        () => {
          reconnects++
          return new Promise(() => undefined)
        },
        () => true,
        WRITE_TIMEOUT_MS,
      )
      const settled = expect(put(withId(veteran(0), 'a'))).rejects.toMatchObject({
        name: SAVE_TIMEOUT_ERROR,
      })
      await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS)
      await settled
      expect(reconnects).toBe(1)
      expect(isReconnectable(Object.assign(new Error('t'), { name: SAVE_TIMEOUT_ERROR }))).toBe(
        false,
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('時間切れの後に開き直しが遅れて終わっても、古い save は書き直さない（新しい save を上書きしない）', async () => {
    vi.useFakeTimers()
    try {
      const written: Save[] = []
      let finishReconnect: () => void = () => undefined
      let calls = 0
      const put = withReconnect(
        (save: Save) => {
          calls++
          if (calls === 1) return Promise.reject(lost())
          written.push(save)
          return Promise.resolve()
        },
        () =>
          new Promise<void>((resolve) => {
            finishReconnect = resolve
          }),
        () => true,
        WRITE_TIMEOUT_MS,
      )
      const old = withId(veteran(0), 'a', 1)
      const settled = expect(put(old)).rejects.toMatchObject({ name: SAVE_TIMEOUT_ERROR })
      await vi.advanceTimersByTimeAsync(WRITE_TIMEOUT_MS)
      await settled
      // 列が次へ進み、新しい save が書かれた後で、開き直しが終わる
      const newer = withId(veteran(1), 'a', 2)
      await put(newer)
      finishReconnect()
      await vi.advanceTimersByTimeAsync(0)
      expect(written).toEqual([newer])
    } finally {
      vi.useRealTimers()
    }
  })

  it('時間内に終われば、その値のまま返す', async () => {
    await expect(withTimeout(Promise.resolve(3), WRITE_TIMEOUT_MS)).resolves.toBe(3)
  })
})

it('空の画面を含め、別タブで変わった同じIDの取込・削除を連携解除より前に止める', async () => {
  const factory = new IDBFactory()
  const a = await openSaveStore(options(factory))
  const b = await openSaveStore(options(factory))
  await b.loadAll()
  const original = withId(veteran(10), 'a', 42)
  await a.put(original)
  const before = vi.fn()
  await expect(b.put(withId(veteran(0), 'a'), before)).rejects.toThrow()
  expect(before).not.toHaveBeenCalled()
  await b.loadAll()
  const newer = withId(veteran(20), 'a', 42)
  await a.put(newer)
  await expect(b.put(original)).rejects.toThrow()
  await expect(b.remove('a')).rejects.toThrow()
  expect(await a.loadAll()).toEqual([newer])
  a.close()
  b.close()
})
