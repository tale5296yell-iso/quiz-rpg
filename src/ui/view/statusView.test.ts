// ステータスの画面（M10 の C7）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { statusView } from './statusView.ts'

const ctx = fixtureContext('full')

describe('statusView', () => {
  it('Lv1：HP・MP は最大、次のレベルまで、呪文は いやし だけ覚えている', () => {
    const v = statusView(veteran(0), ctx)
    expect(v.level).toBe(1)
    expect(v.hp).toBe(v.maxHp)
    expect(v.toNext).toBe(ctx.balance.expTable[1])
    expect(v.expRate).toBe(0)
    expect(v.spells.filter((s) => s.learned).map((s) => s.id)).toEqual(['iyashi'])
    expect(v.spells.find((s) => !s.learned)?.level).toBeGreaterThan(1)
  })

  it('レベルの途中の経験値の割合', () => {
    const start = ctx.balance.expTable[1] ?? 0
    const next = ctx.balance.expTable[2] ?? 0
    const v = statusView(veteran(start + 1), ctx)
    expect(v.level).toBe(2)
    expect(v.expRate).toBeCloseTo(1 / (next - start))
  })

  it('run があれば run の HP・MP', () => {
    const save = enter(veteran(0), ctx)
    const hurt = { ...save, run: { ...runOf(save), hp: 3 } }
    expect(statusView(hurt, ctx).hp).toBe(3)
  })
})
