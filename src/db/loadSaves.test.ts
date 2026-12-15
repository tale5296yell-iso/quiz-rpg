// 起動時の読み込み（M4 の実装レビューの推奨3）。

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { choose, enter, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { loadSaves } from './loadSaves.ts'
import { createMemoryStore, type SaveStore } from './saveStore.ts'

const ctx = fixtureContext('full')

function player(id: string, createdAt: number): Save {
  const base = veteran(0)
  return { ...base, id, profile: { ...base.profile, createdAt } }
}

/** 生の値をそのまま返す保存先 */
function storeOf(rows: unknown[]): SaveStore {
  const memory = createMemoryStore()
  return { ...memory, loadAll: () => Promise.resolve(rows) }
}

describe('loadSaves', () => {
  it('作った順に並べ、読めないデータの ID を数える', async () => {
    const rows: unknown[] = [
      player('b', 20),
      { ...player('bad', 5), schemaVersion: 99 },
      player('a', 10),
      { noId: true },
    ]
    const result = await loadSaves(storeOf(rows), ctx)
    expect(result.players.map((p) => p.id)).toEqual(['a', 'b'])
    expect(result.skippedIds).toEqual(['bad'])
    expect(result.droppedRunIds).toEqual([])
  })

  it('移行のない古い版（v6）は、保存先から消して、読めないデータに数えない', async () => {
    const memory = createMemoryStore()
    const old = { ...player('old', 1), schemaVersion: 6 }
    const removed: string[] = []
    const store: SaveStore = {
      ...memory,
      loadAll: () => Promise.resolve([old, player('a', 2)]),
      remove: (id) => {
        removed.push(id)
        return Promise.resolve()
      },
    }
    const result = await loadSaves(store, ctx)
    expect(removed).toEqual(['old'])
    expect(result.skippedIds).toEqual([])
    expect(result.players.map((p) => p.id)).toEqual(['a'])
  })

  it('古い版を消せなかったら、これまでどおり読めないデータに数える', async () => {
    const store: SaveStore = {
      ...createMemoryStore(),
      loadAll: () => Promise.resolve([{ ...player('old', 1), schemaVersion: 6 }]),
      remove: () => Promise.reject(new Error('消せません')),
    }
    const result = await loadSaves(store, ctx)
    expect(result.skippedIds).toEqual(['old'])
  })

  it('修復で run を捨てたプレイヤーを数える', async () => {
    const save = choose(enter(player('a', 1), ctx, 1), ctx)
    const run = save.run
    if (run === null) throw new Error('run がありません')
    const broken = { ...save, run: { ...run, areaId: 'nowhere' } }
    const result = await loadSaves(storeOf([broken]), ctx)
    expect(result.droppedRunIds).toEqual(['a'])
    expect(result.players[0]?.run).toBeNull()
  })

  it('読み込みに失敗したら、メモリ版に替えて空で始める', async () => {
    let closed = false
    const failing: SaveStore = {
      ...createMemoryStore(),
      kind: 'indexeddb',
      loadAll: () => Promise.reject(new Error('読めません')),
      close: () => {
        closed = true
      },
    }
    const result = await loadSaves(failing, ctx)
    expect(result.store.kind).toBe('memory')
    expect(result.players).toEqual([])
    expect(closed).toBe(true)
  })
})
