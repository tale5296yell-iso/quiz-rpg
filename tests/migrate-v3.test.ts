// v3 → v4 の移行（M13 のミッション。7.2）。v3 は M13 の仮公開（2026-12-09、版 a8e5f4e5）で家族の端末に入りうる。
// - ステージの記録（stages の各枠と boss）に、ミッションの王冠 missions を空（まだ）で足す
// - 進行中の run に、このステージで答えた問題の記録 stageAnswers を空で足す（v3 は記録していない）
// - クリアのイベントに、新しく取った王冠 newMissions を空で足す
// - ほかはそのまま（run も events も捨てない）

import { describe, expect, it } from 'vitest'
import { SaveSchema } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { CURRENT_SCHEMA_VERSION, migrateSave } from '../src/db/migrate.ts'
import { fixtureContext } from './fixtures/content.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { act, enter, runOf, toStageClear, veteran } from './fixtures/play.ts'

const ctx = fixtureContext('full')

/** 今の形の save を v3 の形に戻す（王冠・答えた問題の記録・新しい王冠の知らせを消す） */
function toV3(save: ReturnType<typeof veteran>): unknown {
  const strip = (r: unknown, key: string) => {
    if (typeof r !== 'object' || r === null) return r
    const { [key]: _x, ...rest } = r as Record<string, unknown>
    return rest
  }
  const records = Object.fromEntries(
    Object.entries(save.records).map(([id, r]) => [
      id,
      {
        ...r,
        stages: Object.fromEntries(
          Object.entries(r.stages).map(([k, s]) => [k, strip(s, 'missions')]),
        ),
        boss: strip(r.boss, 'missions'),
      },
    ]),
  )
  const run = save.run === null ? null : strip(save.run, 'stageAnswers')
  const events = save.events.map((e) => strip(e, 'newMissions'))
  return deepFreeze({ ...save, schemaVersion: 3, records, run, events })
}

describe('migrateSave：v3 → v4', () => {
  it('ステージの記録に王冠（まだ）を足し、ほかはそのまま。今の形として読める', () => {
    // ステージ1をクリアして、ステージ2の途中（run あり。フィールドなので戦闘の v5 の項目はない）
    const cleared = toStageClear(enter(veteran(), ctx), ctx)
    const playing = act(cleared, { type: 'nextStage' }, ctx)
    const v3 = toV3(playing)
    const result = migrateSave(v3, { current: 4 })
    if (!result.ok) throw new Error(result.reason)
    expect(CURRENT_SCHEMA_VERSION).toBeGreaterThan(4)
    // v4 の形の確かめは、今の版（v5）まで移して行う
    const now = migrateSave(v3)
    if (!now.ok) throw new Error(now.reason)
    expect(SaveSchema.safeParse(now.raw).success).toBe(true)
    const decoded = decodeSave(v3, ctx)
    if (!decoded.ok) throw new Error(decoded.reason)
    const save = decoded.save
    expect(decoded.repairs).toEqual([])
    expect(save.records.forest?.stages['0']).toEqual({
      ...playing.records.forest?.stages['0'],
      missions: [],
    })
    expect(save.records.forest?.boss).toBeNull()
    // run も events も捨てない。答えた問題の記録は空から
    expect(runOf(save)).toEqual({ ...runOf(playing), stageAnswers: [] })
    expect(save.events).toEqual(playing.events)
    expect(save.eventSeq).toBe(playing.eventSeq)
  })

  it('ステージクリアの場面（イベントにクリアの知らせ）でも読める。新しい王冠の知らせは空', () => {
    const cleared = toStageClear(enter(veteran(), ctx), ctx)
    const decoded = decodeSave(toV3(cleared), ctx)
    if (!decoded.ok) throw new Error(decoded.reason)
    expect(decoded.save.events).toContainEqual(
      expect.objectContaining({ type: 'stageCleared', newMissions: [] }),
    )
  })

  it('ボスの枠にも王冠（まだ）を足す', () => {
    const base = veteran()
    const rec = {
      clears: 1,
      bestCombo: 5,
      fewestQuestions: null,
      noDamageClear: false,
      missions: [true, true, true],
    }
    const save = {
      ...base,
      progress: { ...base.progress, clearedAreaIds: ['forest'] },
      records: { forest: { clears: 1, stages: {}, boss: rec } },
    }
    const decoded = decodeSave(toV3(save), ctx)
    if (!decoded.ok) throw new Error(decoded.reason)
    expect(decoded.save.records.forest?.boss).toEqual({ ...rec, missions: [] })
  })
})
