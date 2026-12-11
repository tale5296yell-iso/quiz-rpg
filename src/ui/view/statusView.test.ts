// ステータスの画面（M10 の C7、M19 の D12）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, FIRST_COMPANION, fresh, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { statusView } from './statusView.ts'

const ctx = fixtureContext('full')

describe('statusView', () => {
  it('仲間 Lv1：HP は最大、次のレベルまで。いその スキルは、まだ ぬしを倒していなくても覚えているものがある', () => {
    const v = statusView(veteran(0), ctx)
    expect(v.members.map((m) => m.id)).toEqual([FIRST_COMPANION])
    const m = v.members[0]
    expect(m?.level).toBe(1)
    expect(m?.hp).toBe(m?.maxHp)
    expect(m?.toNext).toBe(ctx.balance.expTable[1])
    expect(m?.expRate).toBe(0)
    expect(m?.inParty).toBe(true)
    expect(v.spells.filter((s) => s.learned).map((s) => s.id)).toEqual(
      v.spells.filter((s) => s.clears === 0).map((s) => s.id),
    )
    expect(v.spells.find((s) => !s.learned)?.clears).toBeGreaterThan(0)
  })

  it('仲間がいなければ、仲間の欄は空', () => {
    expect(statusView(fresh(), ctx).members).toEqual([])
  })

  it('レベルの途中の経験値の割合', () => {
    const start = ctx.balance.expTable[1] ?? 0
    const next = ctx.balance.expTable[2] ?? 0
    const m = statusView(veteran(start + 1), ctx).members[0]
    expect(m?.level).toBe(2)
    expect(m?.expRate).toBeCloseTo(1 / (next - start))
  })

  it('run があれば run の仲間の HP', () => {
    const save = enter(veteran(0), ctx)
    const run = runOf(save)
    const hurt = { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 3 })) } }
    expect(statusView(hurt, ctx).members[0]?.hp).toBe(3)
  })
})
