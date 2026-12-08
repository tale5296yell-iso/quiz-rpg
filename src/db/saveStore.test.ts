// 保存先のテスト（M4 の C1・C2・C6〜C8）。テストごとに fake-indexeddb の IDBFactory を作る（global を汚さない）。

import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, choose, veteran } from '../../tests/fixtures/play.ts'
import type { SaveV1 } from '../data/saveSchema.ts'
import { createSaveDb } from './db.ts'
import { decodeSave, rawSaveId } from './decode.ts'
import { createMemoryStore, type OpenOptions, openSaveStore } from './saveStore.ts'

const ctx = fixtureContext('full')
const DB = 'test-saves'

function withId(save: SaveV1, id: string, now = 0): SaveV1 {
  return { ...save, id, updatedAt: now }
}

function inBattle(id: string): SaveV1 {
  const started = act(veteran(30), { type: 'startArea', areaId: 'forest', seed: 5 }, ctx)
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

  it('複数のプレイヤーを持てる。同じ ID の put は上書き', async () => {
    const store = await openSaveStore(options(new IDBFactory()))
    await store.put(withId(veteran(0), 'a', 1))
    await store.put(withId(veteran(5), 'b', 2))
    await store.put(withId(veteran(9), 'a', 3))
    const rows = await store.loadAll()
    expect(rows).toHaveLength(2)
    const a = rows.find((r) => rawSaveId(r) === 'a')
    expect(a).toMatchObject({ id: 'a', updatedAt: 3, progress: { exp: 9 } })
    store.close()
  })

  it('連続した put は、待たずに呼んでも順番どおりに残る', async () => {
    const store = await openSaveStore(options(new IDBFactory()))
    const writes = [1, 2, 3, 4, 5].map((n) => store.put(withId(veteran(n), 'a', n)))
    await Promise.all(writes)
    expect(await store.loadAll()).toMatchObject([{ updatedAt: 5, progress: { exp: 5 } }])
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
    await expect(store.put(withId(veteran(0), 'a'))).rejects.toThrow()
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
    await expect(store.put(withId(veteran(0), 'a'))).rejects.toThrow()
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
    expect(await store.loadAll()).toMatchObject([{ id: 'a', progress: { exp: 3 } }])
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
    expect(await store.loadAll()).toMatchObject([{ id: 'a', progress: { exp: 4 } }])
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
  })
})
