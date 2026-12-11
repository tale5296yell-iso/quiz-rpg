// いそ の スキル（M19 の D6。MP なし・クールタイム・倒した ぬし の数で覚える）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, battleOf, choose, enter, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import { canCast, healAmount, spellAvailability } from './spells.ts'

const ctx = fixtureContext('full', BALANCE)
const start = (save: Save) => enter(save, ctx, 1)

/** ぬし を clears 体 倒したプレイヤー */
const cleared = (clears: number): Save => {
  const v = veteran()
  return {
    ...v,
    progress: { ...v.progress, clearedAreaIds: ['a', 'b', 'c'].slice(0, clears) },
  }
}

const hurtOf = (save: Save, hp: number): Save => ({
  ...save,
  run: { ...runOf(save), members: runOf(save).members.map((m) => ({ ...m, hp })) },
})

describe('healAmount（最大HP の healRate、切り上げ）', () => {
  it('切り上げ', () => {
    const rate = BALANCE.spells.iyashi.healRate
    expect(healAmount(10, BALANCE)).toBe(Math.ceil(10 * rate))
    expect(healAmount(24, BALANCE)).toBe(Math.ceil(24 * rate))
  })
})

describe('canCast・spellAvailability', () => {
  it('はじめは いやし・みやぶる。ぬし を倒すたびに1つ覚える（K2）', () => {
    const order = ['mamorinotate', 'futatsukeshi', 'yobinaoshi'] as const
    for (let clears = 0; clears <= 3; clears++) {
      const status = spellAvailability(start(cleared(clears)), ctx)
      expect(status.iyashi.learned && status.miyaburu.learned).toBe(true)
      order.forEach((spell, i) => {
        expect(status[spell].learned).toBe(i < clears)
      })
    }
  })

  it('場面ごと：ジャンル選択では いやし（HP が減っていれば）・みやぶる、出題中は いやし・ふたつけし', () => {
    const hurt = hurtOf(start(cleared(3)), 5)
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

  it('クールタイムの間は使えず、残りを spellAvailability で返す', () => {
    const save = hurtOf(start(veteran()), 5)
    const waiting: Save = { ...save, run: { ...runOf(save), spellCooldowns: { iyashi: 3 } } }
    expect(canCast(waiting, 'iyashi', ctx)).toBe(false)
    expect(canCast(waiting, 'miyaburu', ctx)).toBe(true)
    expect(spellAvailability(waiting, ctx).iyashi).toEqual({
      learned: true,
      castable: false,
      cooldown: 3,
    })
  })

  it('戦闘の外（フィールドでない所）では使えない', () => {
    expect(canCast(veteran(), 'iyashi', ctx)).toBe(false)
  })
})
