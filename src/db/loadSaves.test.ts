// 起動時の読み込み（M4 の実装レビューの推奨3）。

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, choose, veteran } from '../../tests/fixtures/play.ts'
import type { SaveV1 } from '../data/saveSchema.ts'
import { loadSaves } from './loadSaves.ts'
import { createMemoryStore, type SaveStore } from './saveStore.ts'

const ctx = fixtureContext('full')

function player(id: string, createdAt: number): SaveV1 {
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

  it('修復で run を捨てたプレイヤーを数える', async () => {
    const save = choose(
      act(player('a', 1), { type: 'startArea', areaId: 'forest', seed: 1 }, ctx),
      ctx,
    )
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
