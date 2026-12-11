// v2 → v3 の移行（M13 の D2）。移行はコンテンツを見ずに書く（migrateSave は raw しか受け取らない）。
// - reachedStage は空（クリア済みのエリアは計算で全ステージ。まだのエリアはステージ1から）
// - 記録は、クリア回数はそのまま、ボスのステージの枠に { clears, bestCombo, noDamageClear } を移し、最少問題数は null
// - 進行中の run は捨て、events も空に
// M19 の v7 では v6 以前を読まない（N14。tests/migrate-v6.test.ts）ので、v2 → v3 の1段だけを確かめる。

import { describe, expect, it } from 'vitest'
import { migrateSave } from '../src/db/migrate.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** v2 の形の小さな保存データ（森をクリア済み、もう1つのエリアの記録） */
const v2 = deepFreeze({
  id: 'p',
  schemaVersion: 2,
  updatedAt: 1,
  profile: { name: 'た', difficulty: 'relaxed', display: 'kanji', createdAt: 0 },
  progress: { exp: 40, clearedAreaIds: ['forest'], lossStreaks: { forest: { area: 1, boss: 1 } } },
  run: { areaId: 'forest', zakoIds: ['a'], defeatedCount: 0 },
  bestiary: { a: { status: 'met', defeated: 1 } },
  questions: { seenIds: [], stats: {} },
  records: {
    forest: { clears: 2, bestCombo: 9, fewestQuestions: 30, noDamageClear: true },
    sea: { clears: 1, bestCombo: 3, fewestQuestions: 12, noDamageClear: false },
  },
  tutorial: { firstBattleDone: true, seenTips: ['healIntro'] },
  events: [{ type: 'playerDefeated' }],
  eventSeq: 5,
})

describe('migrateSave：v2 → v3', () => {
  it('決めた所だけを変え、ほかはそのまま（入力は書き換えない）', () => {
    // v2 → v3 の1段だけを見る（今の版で読む確かめは外した。M19 の N14）
    const result = migrateSave(v2, { current: 3 })
    if (!result.ok) throw new Error(result.reason)
    expect(result.raw).toEqual({
      ...v2,
      schemaVersion: 3,
      progress: { ...v2.progress, reachedStage: {} },
      run: null,
      events: [],
      records: {
        forest: {
          clears: 2,
          stages: {},
          boss: { clears: 2, bestCombo: 9, fewestQuestions: null, noDamageClear: true },
        },
        sea: {
          clears: 1,
          stages: {},
          boss: { clears: 1, bestCombo: 3, fewestQuestions: null, noDamageClear: false },
        },
      },
    })
  })

  it('記録がなければ空のまま。オブジェクトでない所は触らない（検証が落とす）', () => {
    const result = migrateSave({ ...v2, records: {} }, { current: 3 })
    expect(result.ok && isObject(result.raw) ? result.raw.records : null).toEqual({})
    const broken = migrateSave({ ...v2, progress: 'x' }, { current: 3 })
    expect(broken.ok && isObject(broken.raw) ? broken.raw.progress : null).toBe('x')
  })
})
