import { describe, expect, it } from 'vitest'
import { BALANCE } from '../../src/game/balance.ts'
import {
  arrivalExp,
  buildExpTable,
  EXP_TABLE_PLAN,
  fractionalLevel,
  joinLevels,
} from './exp-table.ts'

describe('経験値の表の計算（M20 の D6）', () => {
  const table = buildExpTable(EXP_TABLE_PLAN)

  it('BALANCE.expTable は、この計算の結果と同じ（Lv60）', () => {
    expect(BALANCE.expTable).toEqual(table)
    expect(table).toHaveLength(60)
  })

  it('BALANCE.whistle.joinLevels は、入口の Lv の計算と同じ（森1・洞窟6・遺跡10）', () => {
    const levels = joinLevels(EXP_TABLE_PLAN, table)
    expect(BALANCE.whistle.joinLevels).toEqual(levels)
    expect(levels.slice(0, 3)).toEqual([1, 6, 10])
  })

  it('Lv15 までは M19 の表のまま', () => {
    expect(table.slice(0, 15)).toEqual(EXP_TABLE_PLAN.base)
  })

  it('累計は増え続け、1つ上がるのに要る量も減らない（Lv15 から先）', () => {
    for (let i = 1; i < table.length; i += 1) {
      expect(table[i] ?? 0).toBeGreaterThan(table[i - 1] ?? 0)
    }
    for (let i = 16; i < table.length; i += 1) {
      const inc = (table[i] ?? 0) - (table[i - 1] ?? 0)
      const prev = (table[i - 1] ?? 0) - (table[i - 2] ?? 0)
      expect(inc).toBeGreaterThanOrEqual(prev - 10)
    }
  })

  it('ぬしに着く Lv：森〜遺跡は今のまま（6・10・13 前後）、エリア16 は目標の Lv、6周で ＋10', () => {
    const { arrival, perArea } = arrivalExp(EXP_TABLE_PLAN)
    const levels = arrival.map((e) => fractionalLevel(table, e))
    expect(levels[0]).toBeGreaterThan(5)
    expect(levels[2]).toBeGreaterThan(12)
    expect(levels.at(-1)).toBeCloseTo(EXP_TABLE_PLAN.targetArrival, 0)
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] ?? 0).toBeGreaterThan(levels[i - 1] ?? 0)
    }
    const grind = (arrival.at(-1) ?? 0) + (perArea.at(-1) ?? 0) * EXP_TABLE_PLAN.grindPasses
    expect(fractionalLevel(table, grind)).toBeCloseTo(
      EXP_TABLE_PLAN.targetArrival + EXP_TABLE_PLAN.grindLevels,
      0,
    )
  })
})
