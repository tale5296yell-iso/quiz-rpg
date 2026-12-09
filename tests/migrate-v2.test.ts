// v2 → v3 の移行（M13 の D2）。移行はコンテンツを見ずに書く（migrateSave は raw しか受け取らない）。
// - reachedStage は空（クリア済みのエリアは計算で全ステージ。まだのエリアはステージ1から）
// - 記録は、クリア回数はそのまま、ボスのステージの枠に { clears, bestCombo, noDamageClear } を移し、最少問題数は null
// - 進行中の run は捨て、events も空に
// v1 の見本（13個）も v1 → … → 今の版で読めることを確かめる。v3 → v4 は tests/migrate-v3.test.ts。

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { SaveSchema } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { CURRENT_SCHEMA_VERSION, migrateSave } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext, type GameContext } from '../src/game/context.ts'
import { lastStageIndex, reachableStageIndex } from '../src/game/stages.ts'
import { fixtureContext } from './fixtures/content.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { act } from './fixtures/play.ts'

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

const fixtures = fixtureContext('full')
const production = (() => {
  const read = readRawContent(resolve('src/data'))
  const parsed = parseContent(read.raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()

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
    // v2 → v3 の1段だけを見る（今の版までの移行は、下で SaveSchema に通す）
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
    const latest = migrateSave(v2)
    if (!latest.ok) throw new Error(latest.reason)
    expect(SaveSchema.safeParse(latest.raw).success).toBe(true)
  })

  it('記録がなければ空のまま。オブジェクトでない所は触らない（検証が落とす）', () => {
    const result = migrateSave({ ...v2, records: {} })
    expect(result.ok && isObject(result.raw) ? result.raw.records : null).toEqual({})
    const broken = migrateSave({ ...v2, progress: 'x' })
    expect(broken.ok && isObject(broken.raw) ? broken.raw.progress : null).toBe('x')
  })
})

describe('v1 の見本 → 今の版（v1 → v2 → v3 → v4）', () => {
  const DIR = resolve('tests/fixtures/saves/v1')
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))
  const ctxOf = (file: string): GameContext =>
    file.startsWith('production-') ? production : fixtures

  it('見本が13個ある', () => {
    expect(files).toHaveLength(13)
  })

  for (const file of files) {
    it(`${file}：読めて、経験値・図鑑・クリア回数・クリアしたエリアが同じ。run は null。クリア済みなら全ステージ`, () => {
      const ctx = ctxOf(file)
      const raw: unknown = deepFreeze(JSON.parse(readFileSync(resolve(DIR, file), 'utf8')))
      if (!isObject(raw)) throw new Error('オブジェクトではありません')
      const decoded = decodeSave(raw, ctx)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      const save = decoded.save
      expect(decoded.repairs).toEqual([])
      expect(save.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      const progress = isObject(raw.progress) ? raw.progress : {}
      expect(save.progress.exp).toBe(progress.exp)
      expect(save.progress.clearedAreaIds).toEqual(progress.clearedAreaIds)
      expect(save.bestiary).toEqual(raw.bestiary)
      expect(save.run).toBeNull()
      const records = isObject(raw.records) ? raw.records : {}
      for (const [id, record] of Object.entries(records)) {
        const before = isObject(record) ? record : {}
        expect(save.records[id]?.clears).toBe(before.clears)
        expect(save.records[id]?.boss?.fewestQuestions).toBeNull()
      }
      const forest = ctx.index.areaById.get('forest')
      if (forest === undefined) throw new Error('森がありません')
      const cleared = save.progress.clearedAreaIds.includes('forest')
      expect(reachableStageIndex(save, forest)).toBe(cleared ? lastStageIndex(forest) : 0)
      // 地図から、選べる一番奥のステージに入れる
      const next = act(
        save,
        {
          type: 'startStage',
          areaId: 'forest',
          stageIndex: reachableStageIndex(save, forest),
          seed: 1,
        },
        ctx,
      )
      expect(next.eventSeq).toBe(save.eventSeq + 1)
    })
  }
})
