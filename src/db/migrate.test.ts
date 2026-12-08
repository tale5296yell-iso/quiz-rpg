import { describe, expect, it } from 'vitest'
import { CURRENT_SCHEMA_VERSION, type MigrationTable, migrateSave } from './migrate.ts'

/** v1 → v2 の仮の移行（名前を変えたことにする） */
function toV2(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) throw new Error('オブジェクトではありません')
  return { ...raw, schemaVersion: 2, renamed: true }
}

describe('migrateSave', () => {
  it('今の版はそのまま通す（同じ値）', () => {
    const raw = { schemaVersion: CURRENT_SCHEMA_VERSION, id: 'a' }
    const result = migrateSave(raw)
    expect(result).toEqual({ ok: true, raw })
    expect(result.ok && result.raw).toBe(raw)
  })

  it('移行の関数を1段ずつ、順に当てる', () => {
    const calls: number[] = []
    const migrations: MigrationTable = {
      1: (raw) => {
        calls.push(1)
        return toV2(raw)
      },
      2: (raw) => {
        calls.push(2)
        if (typeof raw !== 'object' || raw === null) throw new Error('オブジェクトではありません')
        return { ...raw, schemaVersion: 3 }
      },
    }
    const result = migrateSave({ schemaVersion: 1, id: 'a' }, { current: 3, migrations })
    expect(calls).toEqual([1, 2])
    expect(result).toEqual({ ok: true, raw: { schemaVersion: 3, id: 'a', renamed: true } })
  })

  it('途中の版から始めると、その版からの関数だけを当てる', () => {
    const migrations: MigrationTable = {
      1: () => {
        throw new Error('呼ばれないはず')
      },
      2: (raw) => (typeof raw === 'object' && raw !== null ? { ...raw, schemaVersion: 3 } : raw),
    }
    expect(migrateSave({ schemaVersion: 2 }, { current: 3, migrations })).toEqual({
      ok: true,
      raw: { schemaVersion: 3 },
    })
  })

  it('新しすぎる版は newerVersion', () => {
    expect(migrateSave({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toEqual({
      ok: false,
      reason: 'newerVersion',
    })
  })

  it('版がない・整数でない・0以下は noVersion', () => {
    for (const raw of [{}, { schemaVersion: '1' }, { schemaVersion: 1.5 }, { schemaVersion: 0 }]) {
      expect(migrateSave(raw)).toEqual({ ok: false, reason: 'noVersion' })
    }
  })

  it('オブジェクトでなければ notObject', () => {
    for (const raw of [null, 1, 'save', [], undefined]) {
      expect(migrateSave(raw)).toEqual({ ok: false, reason: 'notObject' })
    }
  })

  it('表に抜けがあれば noMigration', () => {
    expect(migrateSave({ schemaVersion: 1 }, { current: 3, migrations: { 1: toV2 } })).toEqual({
      ok: false,
      reason: 'noMigration',
    })
  })

  it('移行の関数が例外を投げたら invalid', () => {
    const migrations: MigrationTable = {
      1: () => {
        throw new Error('こわれた')
      },
    }
    expect(migrateSave({ schemaVersion: 1 }, { current: 2, migrations })).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  it('版を上げない移行の関数は invalid', () => {
    const migrations: MigrationTable = { 1: (raw) => raw }
    expect(migrateSave({ schemaVersion: 1 }, { current: 2, migrations })).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })
})
