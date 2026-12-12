// レアモンスターの出方（M16 の D3）。共有の fixtures は変えず、テストの中で写した content にレアを足す
// （fixtures を変えると、種を固めたほかのテストと e2e の乱数の流れがずれる。M16 の計画レビューの必須）。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  battleOf,
  FIRST_COMPANION,
  fightUntilEnd,
  fresh,
  runOf,
  startAction,
  veteran,
} from '../../tests/fixtures/play.ts'
import { type Save, SaveSchema } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { bestiarySummary } from './save.ts'
import { areaRareIds, isRareMonster } from './stages.ts'

const RARE: Monster = {
  id: 'rare-forest',
  baseId: 'rare',
  name: 'レアン',
  look: 'cute',
  hp: 3,
  attack: 1,
  exp: 18,
  weakness: 'nazonazo',
  favorite: 'rika',
  skill: 'shards',
  hpType: 'frail',
  attackStyle: 'strike',
  art: { emoji: '🍀' },
  description: 'めずらしい',
}

const base = fixtureContent('full')

/** 森にレアを足した ctx（割合は差し替えられる） */
function rareContext(chancePerStage: number, withRare = true): GameContext {
  const content = withRare
    ? {
        ...base,
        monsters: [...base.monsters, RARE],
        areas: base.areas.map((a) => (a.id === 'forest' ? { ...a, rareMonsterId: RARE.id } : a)),
      }
    : base
  return createGameContext(content, { ...BALANCE, rare: { chancePerStage } })
}

/** チュートリアル済みで、森のどのステージも選べる保存 */
const explorer = (): Save => {
  const save = veteran()
  return { ...save, progress: { ...save.progress, reachedStage: { forest: 4 } } }
}

const startStage = (save: Save, ctx: GameContext, stageIndex: number, seed: number) =>
  act(save, startAction(save, seed, 'forest', stageIndex), ctx)

describe('レアの出方（pickZakoIds）', () => {
  it('割合 1 なら、ステージの並びのちょうど1体がレアになる', () => {
    const ctx = rareContext(1)
    for (let seed = 1; seed <= 20; seed++) {
      const ids = runOf(startStage(explorer(), ctx, 1, seed)).zakoIds
      expect(ids.filter((id) => id === RARE.id)).toHaveLength(1)
    }
  })

  it('割合 0 なら、レアは出ない', () => {
    const ctx = rareContext(0)
    for (let seed = 1; seed <= 20; seed++) {
      expect(runOf(startStage(explorer(), ctx, 1, seed)).zakoIds).not.toContain(RARE.id)
    }
  })

  it('入れ替わる位置はランダム（先頭だけでない。2体のステージ1、チュートリアル済み）', () => {
    const ctx = rareContext(1)
    const positions = new Set<number>()
    for (let seed = 1; seed <= 40; seed++) {
      positions.add(runOf(startStage(explorer(), ctx, 0, seed)).zakoIds.indexOf(RARE.id))
    }
    expect(positions.size).toBeGreaterThan(1)
  })

  it('チュートリアルのザコとは入れ替わらない（チュートリアル戦の前のステージ1）', () => {
    const ctx = rareContext(1)
    const area = ctx.index.areaById.get('forest')
    for (let seed = 1; seed <= 20; seed++) {
      const ids = runOf(startStage(fresh(), ctx, 0, seed)).zakoIds
      expect(ids[0]).toBe(area?.tutorialMonsterId)
    }
  })

  it('レアのないエリアでは乱数の流れが今と同じ（並びも、その後の乱数も変わらない）', () => {
    const withRare = rareContext(0.05, false)
    const plain = createGameContext(base, BALANCE)
    for (let seed = 1; seed <= 10; seed++) {
      const a = runOf(startStage(explorer(), withRare, 1, seed))
      const b = runOf(startStage(explorer(), plain, 1, seed))
      expect(a.zakoIds).toEqual(b.zakoIds)
      expect(a.rngState).toEqual(b.rngState)
    }
  })

  it('約5%：ステージの頭 2000回で、レアの出た割合が 3〜7%', () => {
    const ctx = rareContext(BALANCE.rare.chancePerStage)
    let hits = 0
    const n = 2000
    for (let seed = 1; seed <= n; seed++) {
      if (runOf(startStage(explorer(), ctx, 1, seed)).zakoIds.includes(RARE.id)) hits++
    }
    expect(hits / n).toBeGreaterThan(0.03)
    expect(hits / n).toBeLessThan(0.07)
  })
})

describe('レアとの戦いと保存（保存の形は v5 のまま）', () => {
  it('レアと戦って倒すと、ふつうのザコと同じく図鑑に記録され、経験値が入る。保存は SaveSchema を通る', () => {
    const ctx = rareContext(1)
    let save = startStage(explorer(), ctx, 1, 3)
    const ids = runOf(save).zakoIds
    // レアの番まで進める
    save = act(save, { type: 'advance' }, ctx)
    for (let i = 0; i < 10 && battleOf(save).monsterId !== RARE.id; i++) {
      save = fightUntilEnd(save, ctx, true)
      save = act(act(save, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    }
    expect(battleOf(save).monsterId).toBe(RARE.id)
    expect(ids).toContain(RARE.id)
    expect(SaveSchema.safeParse(save).success).toBe(true)
    const expOf = (s: Save) => s.progress.companions.find((c) => c.id === FIRST_COMPANION)?.exp ?? 0
    const expBefore = expOf(save)
    save = fightUntilEnd(save, ctx, true)
    expect(save.bestiary[RARE.id]?.defeated).toBe(1)
    // レアの経験値は約5倍（M20 の P7）
    expect(expOf(save) - expBefore).toBe(Math.floor(RARE.exp * BALANCE.growth.rareExpMultiplier))
    expect(SaveSchema.safeParse(save).success).toBe(true)
  })

  it('中断して開き直しても、並びは引き直さない（run.zakoIds に入っている）', () => {
    const ctx = rareContext(1)
    const save = startStage(explorer(), ctx, 1, 5)
    const reloaded = SaveSchema.parse(JSON.parse(JSON.stringify(save)))
    expect(runOf(reloaded).zakoIds).toEqual(runOf(save).zakoIds)
  })
})

describe('図鑑の数（レアは数えない）', () => {
  it('全体の数（bestiarySummary）にレアを入れず、レアは別に数える', () => {
    const ctx = rareContext(1)
    const save: Save = {
      ...explorer(),
      bestiary: { [RARE.id]: { status: 'met', defeated: 1, favoriteKnown: false } },
    }
    const summary = bestiarySummary(save, ctx.content)
    const plain = bestiarySummary(veteran(), createGameContext(base, BALANCE).content)
    expect(summary.total).toBe(plain.total)
    expect(summary.met).toBe(0)
    expect(summary.rare).toEqual({ met: 1, total: 1 })
  })

  it('areaRareIds・isRareMonster', () => {
    const ctx = rareContext(1)
    const forest = ctx.index.areaById.get('forest')
    if (forest === undefined) throw new Error('森がありません')
    expect(areaRareIds(forest)).toEqual([RARE.id])
    expect(isRareMonster(forest, RARE.id)).toBe(true)
    expect(isRareMonster(forest, forest.bossId)).toBe(false)
  })
})
