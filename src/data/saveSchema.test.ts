import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, choose, fresh } from '../../tests/fixtures/play.ts'
import { newSave } from '../game/save.ts'
import { GameEventSchema, SaveV1Schema } from './saveSchema.ts'

describe('SaveV1Schema', () => {
  it('newSave() が通り、JSON で往復しても同じ', () => {
    const save = newSave({
      id: 'a',
      now: 1,
      name: 'たろう',
      difficulty: 'relaxed',
      display: 'furigana',
    })
    expect(SaveV1Schema.parse(save)).toStrictEqual(save)
    expect(JSON.parse(JSON.stringify(save))).toStrictEqual(save)
  })

  it('戦闘の途中の状態が通る', () => {
    const ctx = fixtureContext()
    let save = act(fresh(), { type: 'startArea', areaId: 'forest', seed: 3 }, ctx)
    save = choose(save, ctx)
    expect(SaveV1Schema.safeParse(save).success).toBe(true)
    expect(JSON.parse(JSON.stringify(save))).toStrictEqual(save)
  })

  it('未知のキー、負の数、正解数が出題数より多い記録を拒む', () => {
    const save = fresh()
    expect(SaveV1Schema.safeParse({ ...save, extra: 1 }).success).toBe(false)
    expect(
      SaveV1Schema.safeParse({ ...save, progress: { ...save.progress, exp: -1 } }).success,
    ).toBe(false)
    expect(
      SaveV1Schema.safeParse({
        ...save,
        questions: { seenIds: [], stats: { 'ikimono-0001': { shown: 1, correct: 2 } } },
      }).success,
    ).toBe(false)
    expect(SaveV1Schema.safeParse({ ...save, schemaVersion: 2 }).success).toBe(false)
  })

  it('GameEvent は種類ごとの形だけを受け付ける', () => {
    expect(
      GameEventSchema.safeParse({ type: 'spellCast', spell: 'iyashi', healed: 5 }).success,
    ).toBe(true)
    expect(
      GameEventSchema.safeParse({ type: 'spellCast', spell: 'iyashi', genre: 'ikimono' }).success,
    ).toBe(false)
    expect(GameEventSchema.safeParse({ type: 'tip', tip: 'unknown' }).success).toBe(false)
  })
})
