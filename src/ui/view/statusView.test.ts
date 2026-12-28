// ステータスの画面（M10 の C7、M19 の D12）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, FIRST_COMPANION, fresh, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { companionsView } from './companionsView.ts'
import { statusView } from './statusView.ts'

const ctx = fixtureContext('full')

describe('statusView', () => {
  it('ぬしを倒す前から使えるスキルと、これから覚えるスキルを分ける', () => {
    const v = statusView(veteran(0), ctx)
    expect(v).not.toHaveProperty('members')
    expect(v.spells.filter((s) => s.learned).map((s) => s.id)).toEqual(
      v.spells.filter((s) => s.clears === 0).map((s) => s.id),
    )
    expect(v.spells.find((s) => !s.learned)?.clears).toBeGreaterThan(0)
  })
})

describe('仲間の成長は仲間一覧で確認できる', () => {
  const members = (save: ReturnType<typeof fresh>) =>
    companionsView(save, ctx).groups.flatMap((group) => group.cards)
  it('レベル1ではHPが最大で、経験値と次のレベルまでの値が分かる', () => {
    const cards = members(veteran(0))
    expect(cards.map((m) => m.id)).toEqual([FIRST_COMPANION])
    const m = cards[0]
    expect(m?.level).toBe(1)
    expect(m?.currentHp).toBe(m?.maxHp)
    expect(m?.toNext).toBe(ctx.balance.expTable[1])
    expect(m?.progress).toBe(0)
    expect(m?.inParty).toBe(true)
  })

  it('仲間がいなければ、仲間の欄は空', () => {
    expect(members(fresh())).toEqual([])
  })

  it('レベルの途中の経験値の割合', () => {
    const start = ctx.balance.expTable[1] ?? 0
    const next = ctx.balance.expTable[2] ?? 0
    const m = members(veteran(start + 1))[0]
    expect(m?.level).toBe(2)
    expect(m?.progress).toBeCloseTo(1 / (next - start))
  })

  it('run があれば run の仲間の HP', () => {
    const save = enter(veteran(0), ctx)
    const run = runOf(save)
    const hurt = { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 3 })) } }
    expect(members(hurt)[0]?.currentHp).toBe(3)
  })
})
