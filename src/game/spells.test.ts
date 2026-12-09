import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, battleOf, choose, enter, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE as REAL_BALANCE } from './balance.ts'
import { canCast, healAmount, spellAvailability } from './spells.ts'

// 経験値の数を前提にしたテストなので、必要経験値の表を固定する（本番の表は sim で調整する）
const BALANCE = { ...REAL_BALANCE, expTable: [0, 10, 22, 45, 70, 100, 140, 190, 250, 320] }
const ctx = fixtureContext('full', BALANCE)
const start = (save: Save) => enter(save, ctx, 1)

describe('healAmount（最大HP の50%、切り上げ）', () => {
  it('Lv1 は5、Lv2（13）は7', () => {
    expect(healAmount(10, BALANCE)).toBe(5)
    expect(healAmount(13, BALANCE)).toBe(7)
  })
})

describe('canCast・spellAvailability（2.7 の表）', () => {
  it('Lv3 で3つを習得。v0.3 の呪文は習得しない', () => {
    const save = start(veteran(22))
    const status = spellAvailability(save, ctx)
    expect(status.iyashi.learned && status.miyaburu.learned && status.futatsukeshi.learned).toBe(
      true,
    )
    expect(status.yobinaoshi).toEqual({ learned: false, castable: false })
    expect(status.mamorinotate).toEqual({ learned: false, castable: false })
  })

  it('場面ごと：ジャンル選択ではいやし（HP が減っていれば）・みやぶる、出題中は3つ', () => {
    const save = start(veteran(22))
    const hurt = { ...save, run: { ...runOf(save), hp: 5 } }
    expect(canCast(hurt, 'iyashi', ctx)).toBe(true)
    expect(canCast(hurt, 'miyaburu', ctx)).toBe(true)
    expect(canCast(hurt, 'futatsukeshi', ctx)).toBe(false)
    const asked = choose(hurt, ctx)
    expect(canCast(asked, 'iyashi', ctx)).toBe(true)
    expect(canCast(asked, 'futatsukeshi', ctx)).toBe(true)
    const answered = act(
      asked,
      { type: 'answer', choice: battleOf(asked).current?.question.correct ?? '' },
      ctx,
    )
    expect(canCast(answered, 'iyashi', ctx)).toBe(false)
    expect(canCast(answered, 'futatsukeshi', ctx)).toBe(false)
  })

  it('MP が足りなければ唱えられない', () => {
    const save = start(veteran(22))
    const low = { ...save, run: { ...runOf(save), hp: 5, mp: 2 } }
    expect(canCast(low, 'iyashi', ctx)).toBe(false)
    expect(canCast(low, 'miyaburu', ctx)).toBe(true)
  })

  it('戦闘の外では唱えられない', () => {
    expect(canCast(veteran(22), 'iyashi', ctx)).toBe(false)
  })
})
