// シャッフルの保存。抽選とは独立に、選択前と出題中の両方を検査する。
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { exportSave, parseImportText } from '../src/db/exportImport.ts'
import { loadSaves } from '../src/db/loadSaves.ts'
import { migrateSave } from '../src/db/migrate.ts'
import { openSaveStore } from '../src/db/saveStore.ts'
import { fixtureContext } from './fixtures/content.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { act, battleOf, runOf, startAction, veteran } from './fixtures/play.ts'
import { shuffleSaves } from './fixtures/shuffleSave.ts'

const ctx = fixtureContext()
const base = veteran()
const { dealt, asked, before, last, after } = shuffleSaves(ctx)

function file(save: unknown) {
  return JSON.stringify({ app: 'shitteru-quest', kind: 'save', save })
}

describe('シャッフルの保存とv13からの移行', () => {
  it('新規はv14。拠点・移動中・選択前・出題中のv13は版だけを進める', () => {
    expect(base.schemaVersion).toBe(14)
    for (const save of [base, act(base, startAction(base), ctx), dealt, asked]) {
      const raw = deepFreeze({ ...save, schemaVersion: 13 })
      const expected = { ok: true, save, repairs: [] }
      expect(decodeSave(raw, ctx)).toStrictEqual(expected)
      expect(parseImportText(file(raw), ctx)).toStrictEqual(expected)
    }
  })

  it('v13以前に枠や印があれば、値にかかわらず移行の前に拒否する', () => {
    for (let schemaVersion = 1; schemaVersion <= 13; schemaVersion++) {
      for (const battle of [
        { shuffleIndex: 0 },
        { shuffleIndex: null },
        { current: { shuffleBonus: true } },
        { current: { shuffleBonus: false } },
      ]) {
        const raw = { schemaVersion, run: { battle } }
        expect(migrateSave(raw, { migrations: {} })).toEqual({ ok: false, reason: 'invalid' })
      }
    }
  })

  it('v14の枠は0〜3の整数、印はtrueだけを受け付ける', () => {
    const invalid = (save: Save, battle: unknown) => {
      const raw = { ...save, run: { ...runOf(save), battle } }
      expect(decodeSave(raw, ctx)).toEqual({ ok: false, reason: 'invalid' })
      expect(parseImportText(file(raw), ctx)).toEqual({ ok: false, reason: 'failed' })
    }
    for (const shuffleIndex of [-1, 4, 0.5, '0', null])
      invalid(dealt, { ...battleOf(dealt), shuffleIndex })
    for (const shuffleBonus of [false, 1, 'true', null])
      invalid(asked, { ...battleOf(asked), current: { ...battleOf(asked).current, shuffleBonus } })
  })

  it('選択前と出題中の保存を端末・ファイルからそのまま復元し、旧版では拒否する', async () => {
    for (const save of [before, last, after]) {
      const options = { dbName: 'shuffle', indexedDB: new IDBFactory(), IDBKeyRange }
      const store = await openSaveStore(options)
      expect(store.kind).toBe('indexeddb')
      await store.put(save)
      store.close()
      const reopened = await openSaveStore(options)
      expect((await loadSaves(reopened, ctx, { current: 13 })).skippedIds).toEqual([save.id])
      expect((await loadSaves(reopened, ctx)).players).toStrictEqual([save])
      reopened.close()
      const { text } = exportSave(save, { exportedAt: 1, dateLabel: '20261226' })
      expect(parseImportText(text, ctx)).toStrictEqual({ ok: true, save, repairs: [] })
      expect(decodeSave(save, ctx, { current: 13 })).toEqual({ ok: false, reason: 'newerVersion' })
    }
  })
})
