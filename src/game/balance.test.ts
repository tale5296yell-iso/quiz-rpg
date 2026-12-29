import { describe, expect, it } from 'vitest'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import {
  DIFFICULTIES,
  GENERATED_GENRE_IDS,
  GENRE_IDS,
  HANDMADE_GENRE_IDS,
  SPELL_IDS,
} from './types.ts'

describe('BALANCE の整合', () => {
  it('どの難易度も、★の重みの合計が100で、負の重みがない', () => {
    for (const difficulty of DIFFICULTIES) {
      const weights = BALANCE.difficultyWeights[difficulty]
      expect(weights.reduce((sum, w) => sum + w, 0)).toBe(100)
      expect(weights.every((w) => w >= 0)).toBe(true)
    }
  })

  it('のんびりの敵の強さを調整しても、★1〜5の出現率は変えない', () => {
    expect(BALANCE.difficultyWeights.relaxed).toEqual([70, 20, 7, 2, 1])
  })

  it('難易度が上がるほど、★の期待値が上がる', () => {
    const expected = DIFFICULTIES.map((d) =>
      BALANCE.difficultyWeights[d].reduce((sum, w, i) => sum + (w * (i + 1)) / 100, 0),
    )
    expect(at(expected, 0)).toBeLessThan(at(expected, 1))
    expect(at(expected, 1)).toBeLessThan(at(expected, 2))
  })

  it('必要経験値の表は0から始まり、単調に増える', () => {
    expect(at(BALANCE.expTable, 0)).toBe(0)
    for (let i = 1; i < BALANCE.expTable.length; i++) {
      expect(at(BALANCE.expTable, i)).toBeGreaterThan(at(BALANCE.expTable, i - 1))
    }
  })

  it('いそ の スキルは、クールタイムが1以上で、はじめの2つ（いやし・みやぶる）は はじめから覚えている（M19 の K2）', () => {
    for (const id of SPELL_IDS) {
      expect(BALANCE.spells[id].cooldown).toBeGreaterThanOrEqual(1)
    }
    expect(BALANCE.spells.iyashi.learnAfterClears).toBe(0)
    expect(BALANCE.spells.miyaburu.learnAfterClears).toBe(0)
  })

  it('仲間のスキルは、進化すると クールタイムが短くなるか変わらない（N12）', () => {
    for (const skill of Object.values(BALANCE.party.skills)) {
      if ('cooldown' in skill) {
        expect(skill.cooldown).toBeGreaterThanOrEqual(1)
        expect(skill.evolvedCooldown).toBeLessThanOrEqual(skill.cooldown)
      }
    }
  })

  it('HP の型は じょうぶ ≧ ふつう ≧ きゃしゃ（base と perLevel の両方）', () => {
    const { sturdy, normal, frail } = BALANCE.party.hpTypes
    expect(sturdy.base).toBeGreaterThanOrEqual(normal.base)
    expect(normal.base).toBeGreaterThanOrEqual(frail.base)
    expect(sturdy.perLevel).toBeGreaterThanOrEqual(normal.perLevel)
    expect(normal.perLevel).toBeGreaterThanOrEqual(frail.perLevel)
  })

  it('敵の強さの倍率は、難易度が上がるほど下がらない（M19 の D13）', () => {
    const { relaxed, normal, challenge } = BALANCE.enemyScale
    expect(relaxed).toEqual({ hp: 0.82, attack: 1.05 })
    expect(normal.hp).toBeGreaterThanOrEqual(relaxed.hp)
    expect(challenge.hp).toBeGreaterThanOrEqual(normal.hp)
    expect(normal.attack).toBeGreaterThanOrEqual(relaxed.attack)
    expect(challenge.attack).toBeGreaterThanOrEqual(normal.attack)
  })

  it('ジャンルの候補の数は、2以上12以下', () => {
    expect(BALANCE.genreChoicesPerTurn).toBeGreaterThanOrEqual(2)
    expect(BALANCE.genreChoicesPerTurn).toBeLessThanOrEqual(12)
  })

  it('v0.1 の問題数の目標は、1ジャンル18問（design.md 5.2）', () => {
    expect(BALANCE.contentTargets.starCounts.reduce((sum, n) => sum + n, 0)).toBe(18)
  })

  it('テーマ弱点の割合の範囲は 0〜1 の中で、下限 ≦ 上限', () => {
    const { min, max } = BALANCE.contentRules.themeWeaknessRatio
    expect(min).toBeGreaterThanOrEqual(0)
    expect(max).toBeLessThanOrEqual(1)
    expect(min).toBeLessThanOrEqual(max)
  })
})

describe('ジャンルの一覧', () => {
  it('手作業のジャンルと自動生成のジャンルを合わせると、GENRE_IDS と同じ（順も同じ）', () => {
    const generated: readonly string[] = GENERATED_GENRE_IDS
    const handmade: readonly string[] = HANDMADE_GENRE_IDS
    expect(GENRE_IDS.filter((id) => !generated.includes(id))).toEqual(handmade)
    expect(GENRE_IDS.filter((id) => generated.includes(id))).toEqual(generated)
  })
})
