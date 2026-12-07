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

  it('呪文の習得レベルは、定義の順に昇順で、v0.1 の呪文は v0.1 のレベル上限までに覚える', () => {
    const levels = SPELL_IDS.map((id) => BALANCE.spells[id].learnLevel)
    expect([...levels].sort((a, b) => a - b)).toEqual(levels)
    for (const id of SPELL_IDS) {
      const spell = BALANCE.spells[id]
      expect(spell.mpCost).toBeGreaterThan(0)
      if (spell.since === 'v0.1') {
        expect(spell.learnLevel).toBeLessThanOrEqual(BALANCE.expTable.length)
      }
    }
  })

  it('Lv1 で使える呪文の消費MPが、Lv1 の最大MP以下', () => {
    for (const id of SPELL_IDS) {
      const spell = BALANCE.spells[id]
      if (spell.learnLevel === 1) {
        expect(spell.mpCost).toBeLessThanOrEqual(BALANCE.player.baseMp)
      }
    }
  })

  it('コンボの区切りと倍率が正しい範囲にある', () => {
    const { combo } = BALANCE
    expect(combo.specialEvery).toBeGreaterThanOrEqual(2)
    expect(combo.superAt).toBeGreaterThan(combo.specialEvery)
    expect(combo.superMultiplier).toBeGreaterThan(combo.specialMultiplier)
    expect(combo.specialMultiplier).toBeGreaterThan(1)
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
