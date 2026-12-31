// 通しテスト（design.md 10章、M2 の 2.8 の末尾・C20）。

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { FIRST_COMPANION, veteran } from '../../tests/fixtures/play.ts'
import { type Save, SaveSchema } from '../data/saveSchema.ts'
import { type SimPolicy, simulateArea } from './simulate.ts'

const ctx = fixtureContext('full')

const policy = (accuracy: number, overrides: Partial<SimPolicy> = {}): SimPolicy => ({
  knowledge: () => accuracy,
  genreChoice: 'weaknessIfKnown',
  spells: 'use',
  afterBossLoss: 'walkAfterStreak',
  ...overrides,
})

const run = (p: SimPolicy, seed = 1, extra: { save?: Save; onStep?: (s: Save) => Save } = {}) =>
  simulateArea({ ctx, policy: p, seed, areaId: 'forest', maxQuestions: 400, ...extra })

describe('simulateArea', () => {
  it('いつも正解：知恵比べで キノコン が仲間になり、一度も負けずにクリア。キノコン の経験値は倒した敵の経験値の和', () => {
    const result = run(policy(1))
    expect(result.cleared).toBe(true)
    expect(result.firstTryClear).toBe(true)
    expect(result.bossLosses + result.zakoLosses).toBe(0)
    const save = result.finalSave
    expect(save.run).toBeNull()
    const defeated = Object.entries(save.bestiary).filter(([, e]) => e.defeated > 0)
    const expected = defeated.reduce(
      (sum, [id, e]) => sum + (ctx.index.monsterById.get(id)?.exp ?? 0) * e.defeated,
      0,
    )
    expect(defeated.reduce((sum, [, e]) => sum + e.defeated, 0)).toBe(5)
    expect(save.progress.companions).toEqual([{ id: FIRST_COMPANION, exp: expected, visits: 1 }])
    expect(result.tutorial).toEqual({ weaknessHit: true, losses: 0 })
    expect(result.firstBossLevel).toBeGreaterThan(1)
  })

  it('いつも不正解：知恵比べでは負けずに上限で打ち切られる（止まらない）', () => {
    const result = run(policy(0, { spells: 'none', guess: 'wrong' }))
    expect(result.cleared).toBe(false)
    expect(result.capped).toBe(true)
    expect(result.zakoLosses).toBe(0)
    expect(result.finalSave.tutorial.firstBattleDone).toBe(false)
  })

  it('いつも不正解（仲間あり）：入口に戻ることを繰り返し、上限で打ち切られる', () => {
    const result = run(policy(0, { spells: 'none', guess: 'wrong' }), 1, { save: veteran() })
    expect(result.cleared).toBe(false)
    expect(result.capped).toBe(true)
    expect(result.zakoLosses).toBeGreaterThan(10)
  })

  it('ザコは正解・ボスは不正解：入口に戻らず、ボスの直前から再挑戦できる', () => {
    const p = policy(0, {
      knowledge: ({ isBoss }) => (isBoss ? 0 : 1),
      spells: 'none',
      afterBossLoss: 'retry',
      guess: 'wrong',
    })
    const result = simulateArea({ ctx, policy: p, seed: 2, areaId: 'forest', maxQuestions: 60 })
    expect(result.cleared).toBe(false)
    expect(result.zakoLosses).toBe(0)
    expect(result.bossLosses).toBeGreaterThan(3)
    // 入口に戻らないので、ザコと戦うのは最初の4体だけ
    const zakoDefeated = Object.entries(result.finalSave.bestiary)
      .filter(([id]) => id !== 'kumagon-forest')
      .reduce((sum, [, e]) => sum + e.defeated, 0)
    expect(zakoDefeated).toBe(4)
  })

  it('ボスに負けるたびに、与えたダメージに応じた経験値が付く', () => {
    const p = policy(0, {
      knowledge: ({ isBoss }) => (isBoss ? 0.3 : 1),
      spells: 'none',
      afterBossLoss: 'retry',
      guess: 'wrong',
    })
    const gained: number[] = []
    const result = simulateArea({
      ctx,
      policy: p,
      seed: 3,
      areaId: 'forest',
      maxQuestions: 80,
      onStep: (s) => {
        for (const e of s.events) {
          if (e.type === 'expGained' && e.reason === 'bossDefeat') gained.push(e.amount)
        }
        return s
      },
    })
    expect(result.bossLosses).toBeGreaterThan(0)
    // ダメージを与えずに負けたときは経験値0で、イベントも出ない
    expect(gained.length).toBeGreaterThan(0)
    expect(gained.length).toBeLessThanOrEqual(result.bossLosses)
    expect(gained.every((amount) => amount > 0)).toBe(true)
  })

  it('同じシードなら同じ結果。途中の save はすべてスキーマを通り、JSON で往復しても同じ', () => {
    const states: Save[] = []
    const a = run(policy(0.6), 5, {
      onStep: (s) => {
        states.push(s)
        return s
      },
    })
    const b = run(policy(0.6), 5)
    expect(a.finalSave).toStrictEqual(b.finalSave)
    expect(a.questions).toBe(b.questions)
    expect(states.length).toBeGreaterThan(50)
    for (const s of states) {
      expect(SaveSchema.safeParse(s).success).toBe(true)
      expect(JSON.parse(JSON.stringify(s))).toStrictEqual(s)
    }
  })

  it('毎回 JSON を経由して続けても（再開）、最後の状態が同じ', () => {
    const plain = run(policy(0.7), 8)
    const resumed = run(policy(0.7), 8, { onStep: (s) => JSON.parse(JSON.stringify(s)) })
    expect(resumed.finalSave).toStrictEqual(plain.finalSave)
  })

  it('sparse（各ジャンル1問）でも出題が止まらず、クリアできる', () => {
    const sparse = fixtureContext('sparse')
    for (const seed of [1, 2, 3]) {
      const result = simulateArea({
        ctx: sparse,
        policy: policy(0.8),
        seed,
        areaId: 'forest',
        maxQuestions: 400,
      })
      expect(result.cleared).toBe(true)
    }
  })

  it('チュートリアルを終えた save から始められる', () => {
    const result = run(policy(1), 3, { save: veteran() })
    expect(result.cleared).toBe(true)
    expect(result.tutorial.weaknessHit).toBe(false)
  })
})

describe('シャッフルの選択方針', () => {
  const alwaysOffer = fixtureContext('full', { ...ctx.balance, shuffleChance: 1 })
  const params = { ctx: alwaysOffer, areaId: 'forest', maxQuestions: 100, seed: 1, save: veteran() }

  it('既定では見えている通常札だけを比較し、元札の知識を参照しない', () => {
    let before = params.save
    let offers = 0
    const result = simulateArea({
      ...params,
      policy: policy(1, {
        genreChoice: 'bestExpected',
        knowledge: ({ genre }) => {
          const battle = before.run?.battle
          if (battle?.phase === 'selectGenre' && battle.shuffleIndex !== undefined) {
            expect(genre).not.toBe(battle.genreOptions[battle.shuffleIndex]?.genre)
          }
          return 1
        },
      }),
      onStep: (next) => {
        const battle = before.run?.battle
        if (
          battle?.shuffleIndex !== undefined &&
          next.events.some((e) => e.type === 'questionShown')
        ) {
          offers++
          expect(next.run?.battle?.current?.shuffleBonus).toBeUndefined()
        }
        before = next
        return next
      },
    })
    expect(result.cleared).toBe(true)
    expect(offers).toBeGreaterThan(0)
  })

  it.each(['always', 'noWeakness'] as const)(
    '%s では方針どおりの枠を選び、出題後は実ジャンルで正答を判定する',
    (shuffle) => {
      let before = params.save
      let chosen = 0
      let skipped = 0
      const result = simulateArea({
        ...params,
        policy: policy(1, {
          genreChoice: 'weaknessIfKnown',
          shuffle,
          knowledge: ({ genre }) => {
            expect(genre).toBe(before.run?.battle?.current?.question.genre)
            return 1
          },
        }),
        onStep: (next) => {
          const battle = before.run?.battle
          if (
            battle?.shuffleIndex !== undefined &&
            next.events.some((e) => e.type === 'questionShown')
          ) {
            const current = next.run?.battle?.current
            const weakness = ctx.index.monsterById.get(battle.monsterId)?.weakness
            const known = before.bestiary[battle.monsterId]?.status === 'weaknessKnown'
            if (
              shuffle === 'noWeakness' &&
              known &&
              battle.genreOptions.some((o) => o.genre === weakness)
            ) {
              skipped++
              expect(current?.shuffleBonus).toBeUndefined()
              expect(current?.question.genre).toBe(weakness)
            } else {
              chosen++
              expect(current?.shuffleBonus).toBe(true)
              expect(current?.question.stars).toBe(battle.genreOptions[battle.shuffleIndex]?.stars)
            }
          }
          before = next
          return next
        },
      })
      expect(result.cleared).toBe(true)
      expect(chosen).toBeGreaterThan(0)
      if (shuffle === 'noWeakness') expect(skipped).toBeGreaterThan(0)
      expect(result.chosenStars.reduce((sum, n) => sum + n, 0)).toBe(result.questions)
    },
  )
})
