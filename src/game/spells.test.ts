// いそ の スキル（M19 の D6。MP なし・クールタイム・倒した ぬし の数で覚える）

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import { act, battleOf, choose, enter, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { companionInfo } from './party.ts'
import { canCast, healAmount, soupTarget, spellAvailability } from './spells.ts'

const ctx = fixtureContext('full', BALANCE)
const start = (save: Save) => enter(save, ctx, 1)

/** ぬし を clears 体 倒したプレイヤー */
const cleared = (clears: number): Save => {
  const v = veteran()
  return {
    ...v,
    progress: { ...v.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e'].slice(0, clears) },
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
    const order = [
      'mamorinotate',
      'futatsukeshi',
      'yobinaoshi',
      'betsunomichi',
      'attakasupu',
    ] as const
    for (let clears = 0; clears <= 5; clears++) {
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

  it('弱点が分かっていれば、旧版で敵の得意が未判明でもみやぶるを使えない', () => {
    const save = start(veteran())
    const known: Save = {
      ...save,
      bestiary: {
        [battleOf(save).monsterId]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false },
      },
    }
    expect(canCast(known, 'miyaburu', ctx)).toBe(false)
    expect(canCast(choose(known, ctx), 'miyaburu', ctx)).toBe(false)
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

/** 問題を1問ずつ複製した ctx（fixtures は ジャンル・★ ごとに1問なので、替える先を作る） */
const twinCtx = (() => {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      questions: [
        ...content.questions,
        ...content.questions.map((q) => ({ ...q, id: `${q.id}-twin` })),
      ],
    },
    BALANCE,
  )
})()

describe('べつのみち（M23 の Q1・D7）', () => {
  it('同じジャンル・同じ★に ほかの問題がなければ押せない', () => {
    const asked = choose(start(cleared(4)), ctx)
    expect(canCast(asked, 'betsunomichi', ctx)).toBe(false)
  })

  it('出題中、答える前だけ使え、今の問題を同じジャンル・同じ★の別の問題に替える', () => {
    const c = twinCtx
    const save = enter(cleared(4), c, 1)
    expect(canCast(save, 'betsunomichi', c)).toBe(false)
    const asked = choose(save, c)
    expect(canCast(asked, 'betsunomichi', c)).toBe(true)
    const before = battleOf(asked).current
    const swapped = act(asked, { type: 'castSpell', spell: 'betsunomichi' }, c)
    const after = battleOf(swapped).current
    expect(after?.question.id).not.toBe(before?.question.id)
    expect(after?.question.genre).toBe(before?.question.genre)
    expect(after?.question.stars).toBe(before?.question.stars)
    expect(after?.drawnStars).toBe(before?.drawnStars)
    expect(after?.answered).toBeNull()
    expect(battleOf(swapped).questionCount).toBe(battleOf(asked).questionCount)
    expect(runOf(swapped).spellCooldowns.betsunomichi).toBe(BALANCE.spells.betsunomichi.cooldown)
    expect(canCast(swapped, 'betsunomichi', c)).toBe(false)
    const answered = act(
      asked,
      { type: 'answer', choice: battleOf(asked).current?.question.correct ?? '' },
      c,
    )
    expect(canCast(answered, 'betsunomichi', c)).toBe(false)
  })

  it('ぬしを3体までしか倒していなければ覚えていない', () => {
    expect(canCast(choose(enter(cleared(3), twinCtx, 1), twinCtx), 'betsunomichi', twinCtx)).toBe(
      false,
    )
  })
})

describe('あったか スープ（M24 の Q1・D6）', () => {
  const party = ['kinokon-forest', 'mokomoko-forest', 'donguri-forest']
  const fighter = (clears: number): Save => {
    const v = cleared(clears)
    return {
      ...v,
      progress: {
        ...v.progress,
        companions: party.map((id) => ({ id, exp: 0, visits: 1 })),
        party,
      },
    }
  }
  const maxOf = (save: Save, id: string) => companionInfo(save, id, ctx)?.maxHp ?? 0
  const withHp = (save: Save, hp: Readonly<Record<string, number>>): Save => ({
    ...save,
    run: {
      ...runOf(save),
      members: runOf(save).members.map((m) => ({ ...m, hp: hp[m.id] ?? m.hp })),
    },
  })

  it('ぬしを5体 倒すと覚える。全員が満タンなら押せない', () => {
    expect(BALANCE.spells.attakasupu.learnAfterClears).toBe(5)
    const save = start(fighter(5))
    expect(spellAvailability(save, ctx).attakasupu.learned).toBe(true)
    expect(canCast(save, 'attakasupu', ctx)).toBe(false)
    expect(spellAvailability(start(fighter(4)), ctx).attakasupu.learned).toBe(false)
  })

  it('HP の割合が いちばん低い子（気絶していない）を最大HP まで回復。同じ割合なら顔ぶれの順', () => {
    const save = start(fighter(5))
    const [a, b, c] = party
    if (a === undefined || b === undefined || c === undefined) throw new Error('顔ぶれ')
    // b は割合が いちばん低い。c は気絶（選ばない）
    const hurt = withHp(save, { [a]: maxOf(save, a) - 1, [b]: 1, [c]: 0 })
    expect(soupTarget(hurt, ctx)).toEqual({
      id: b,
      maxHp: maxOf(save, b),
      healed: maxOf(save, b) - 1,
    })
    expect(canCast(hurt, 'attakasupu', ctx)).toBe(true)
    const cast = act(hurt, { type: 'castSpell', spell: 'attakasupu' }, ctx)
    expect(cast.events).toEqual([
      { type: 'spellCast', spell: 'attakasupu', targetId: b, healed: maxOf(save, b) - 1 },
    ])
    expect(runOf(cast).members.map((m) => m.hp)).toEqual([maxOf(save, a) - 1, maxOf(save, b), 0])
    expect(runOf(cast).spellCooldowns.attakasupu).toBe(BALANCE.spells.attakasupu.cooldown)
    expect(canCast(cast, 'attakasupu', ctx)).toBe(false)
    // 同じ割合なら顔ぶれの順（a と b を ちょうど半分に）
    const half = withHp(save, {
      [a]: maxOf(save, a) / 2,
      [b]: maxOf(save, b) / 2,
    })
    if (Number.isInteger(maxOf(save, a) / 2) && Number.isInteger(maxOf(save, b) / 2)) {
      expect(soupTarget(half, ctx)?.id).toBe(a)
    }
  })

  it('フィールドでは使えない（いやし だけ）', () => {
    const save = start(fighter(5))
    const field: Save = { ...save, run: { ...runOf(save), battle: null } }
    expect(canCast(withHp(field, { [party[0] ?? '']: 1 }), 'attakasupu', ctx)).toBe(false)
  })
})
