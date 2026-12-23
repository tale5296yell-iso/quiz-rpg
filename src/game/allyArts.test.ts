import { describe, expect, it } from 'vitest'
import { loadContent } from '../data/load.ts'
import type { Save } from '../data/saveSchema.ts'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import {
  allyArt,
  bondCooldown,
  companionInfo,
  freshMembers,
  isPassiveSkill,
  skillCooldown,
  skillTier,
  star2Kind,
  victoryGains,
  victoryRewards,
} from './party.ts'
import { newSave } from './save.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const level25 = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
function player(ids: readonly string[], exp: number, visits = 1): Save {
  const save = newSave({
    id: 'test',
    name: 'テスト',
    now: 0,
    display: 'kanji',
    difficulty: 'normal',
  })
  return {
    ...save,
    progress: { ...save.progress, companions: ids.map((id) => ({ id, exp, visits })) },
  }
}

describe('仲間ごとの技', () => {
  it('加入対象に42種の技を割り当て、元の型と進化前後の待ちを照合する', () => {
    const ids = [...ctx.index.rankById.keys()]
    expect(ids).toHaveLength(146)
    expect(Object.keys(BALANCE.allyArts).sort()).toEqual(ids.sort())
    const names = new Set<string>()
    for (const [id, rank] of ctx.index.rankById) {
      const monster = ctx.index.monsterById.get(id)
      if (!monster) throw new Error(id)
      for (const evolved of [false, true]) {
        const art = allyArt(id, evolved, ctx.balance, monster.skill)
        if (!art) throw new Error(id)
        names.add(art.n)
        expect(art.ct === 0, id).toBe(isPassiveSkill(monster.skill))
        const previous = skillCooldown(
          monster.skill,
          skillTier(monster.skill, rank, evolved),
          ctx.balance,
        )
        for (const bond of [1, 2, 3]) {
          const next = bondCooldown(art.ct, monster.skill, rank, bond, ctx.balance, art)
          const old = bondCooldown(previous, monster.skill, rank, bond, ctx.balance)
          expect(next, id).toBeLessThanOrEqual(old)
          if (art.ct) expect(next, id).toBeGreaterThanOrEqual(ctx.balance.bond.cooldownMin)
        }
      }
    }
    expect(names.size).toBe(42)
  })
  it('ヨミミは進化で効果を増やし、カサクラゲは準備を短縮。仲よしの恩恵を失わない', () => {
    const kasa = 'kasakurage-cave'
    const yomi = 'yomimi-library'
    const before = player([kasa, yomi], level25 - 1, 2)
    const after = player([kasa, yomi], level25, 2)
    expect(companionInfo(before, yomi, ctx)).toMatchObject({
      cooldown: 2,
      art: { n: '早読み', ct: 3, amt: 3 },
    })
    expect(companionInfo(after, yomi, ctx)).toMatchObject({
      cooldown: 2,
      art: { n: '早読み', ct: 3, amt: 4 },
    })
    expect(companionInfo(before, kasa, ctx)).toMatchObject({
      cooldown: 3,
      art: { n: '傘のしずく', extra: 4 },
    })
    expect(companionInfo(after, kasa, ctx)).toMatchObject({
      cooldown: 2,
      art: { n: '傘のしずく', extra: 4 },
    })
    const plain = companionInfo(player([kasa], level25 - 1), kasa, ctx)
    expect(companionInfo(before, kasa, ctx)?.maxHp).toBeGreaterThan(plain?.maxHp ?? 0)
  })
  it('準備が進化で下限に達する仲間は、★2で短縮の代わりに最大HPが増える', () => {
    const id = 'kumagon-forest'
    const before = companionInfo(player([id], level25 - 1, 2), id, ctx)
    const after = companionInfo(player([id], level25, 2), id, ctx)
    if (!before || !after) throw new Error(id)
    expect(star2Kind(before.monster.skill, before.rank, ctx.balance, before.art)).toBe('cooldown')
    expect(star2Kind(after.monster.skill, after.rank, ctx.balance, after.art)).toBe('maxHp')
    expect(before.cooldown).toBe(after.cooldown)
    expect(after.maxHp).toBeGreaterThan(companionInfo(player([id], level25), id, ctx)?.maxHp ?? 0)
  })
})

describe('戦闘経験値の配り分け', () => {
  const bird = 'hanadori-fruit'
  const star = 'nagarerisu-observatory'
  const pearl = 'shinjun-cave'
  const bench = 'kinokon-forest'
  it('同じレベルなら編成順で1匹を選び、控えには流れ星を適用。見込みと配布額が一致する', () => {
    const save = player([bird, star, pearl, bench], level25)
    const team = freshMembers(save, [star, bird, pearl], ctx)
    const rewards = victoryRewards(save, team, 23, ctx)
    expect([star, bird, pearl, bench].map(rewards.forId)).toEqual([41, 34, 34, 18])
    expect(victoryGains(save, team, 23, ctx).map((m) => m.exp)).toEqual([41, 34, 34])
  })
  it('巣立ちは気絶している子を含めて最も低いレベルに効き、他の仲間と控えに波及しない', () => {
    const base = player([bird, star, bench], level25)
    const save = {
      ...base,
      progress: {
        ...base.progress,
        companions: base.progress.companions.map((c) => (c.id === star ? { ...c, exp: 0 } : c)),
      },
    }
    const team = freshMembers(save, [bird, star], ctx).map((m) => ({ ...m, hp: 0 }))
    const rewards = victoryRewards(save, team, 100, ctx)
    expect([bird, star, bench].map(rewards.forId)).toEqual([100, 180, 65])
  })
  it('★2の倍率は持ち主の対象にのみ加算。経験アップを重ねても最大値だけ使う', () => {
    const save = player([bird, star, pearl, bench], level25, 2)
    const team = freshMembers(save, [bird, star, pearl], ctx)
    const rewards = victoryRewards(save, team, 100, ctx)
    expect([bird, star, pearl, bench].map(rewards.forId)).toEqual([190, 160, 160, 85])
  })
})
