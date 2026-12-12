import { describe, expect, it } from 'vitest'
import type { Area } from '../data/schema.ts'
import { BALANCE, type Balance } from './balance.ts'
import {
  learnedSpells,
  levelFromExp,
  levelProgress,
  nextLevelExp,
  spellsLearnedBetween,
  unlockedAreaIds,
} from './progression.ts'

describe('レベル（design.md 7.1）', () => {
  // 計算の確かめなので、表は決まった値にする（本番の表は sim で決め直す。M13 の D6）
  const balance = { ...BALANCE, expTable: [0, 10, 22, 45, 70, 100, 140, 190, 250, 320] }
  it('累計経験値の表のとおりに上がる', () => {
    expect(levelFromExp(0, balance)).toBe(1)
    expect(levelFromExp(9, balance)).toBe(1)
    expect(levelFromExp(10, balance)).toBe(2)
    expect(levelFromExp(21, balance)).toBe(2)
    expect(levelFromExp(22, balance)).toBe(3)
    expect(levelFromExp(320, balance)).toBe(10)
    expect(levelFromExp(99999, balance)).toBe(10)
  })

  it('次のレベルに必要な経験値（上限なら null）', () => {
    expect(nextLevelExp(1, balance)).toBe(10)
    expect(nextLevelExp(10, balance)).toBeNull()
  })
})

describe('いそ の スキルの習得（M19 の N7・K2：ぬしに勝つごとに1つ）', () => {
  it('はじめ いやし・みやぶる、森 まもりのたて、洞窟 ふたつけし、遺跡 よびなおし', () => {
    expect(learnedSpells(0, BALANCE)).toEqual(['iyashi', 'miyaburu'])
    expect(learnedSpells(1, BALANCE)).toEqual(['iyashi', 'miyaburu', 'mamorinotate'])
    expect(learnedSpells(2, BALANCE)).toEqual([
      'iyashi',
      'miyaburu',
      'mamorinotate',
      'futatsukeshi',
    ])
    expect(learnedSpells(3, BALANCE)).toEqual([
      'iyashi',
      'miyaburu',
      'mamorinotate',
      'futatsukeshi',
      'yobinaoshi',
    ])
  })

  it('ぬしの数が増えたときに、新しく覚える スキル', () => {
    expect(spellsLearnedBetween(0, 1, BALANCE)).toEqual(['mamorinotate'])
    expect(spellsLearnedBetween(1, 3, BALANCE)).toEqual(['futatsukeshi', 'yobinaoshi'])
    expect(spellsLearnedBetween(2, 2, BALANCE)).toEqual([])
  })

  it('レベルの表は Lv60 まで（M20 の P4）。今のレベルの中の進み', () => {
    expect(BALANCE.expTable).toHaveLength(60)
    expect(levelFromExp(1_000_000, BALANCE)).toBe(60)
    expect(levelProgress(300, BALANCE)).toBe(0)
    expect(levelProgress(340, BALANCE)).toBeCloseTo(0.5)
    expect(levelProgress(1_000_000, BALANCE)).toBe(1)
  })

  it('差し替えた balance の覚える順に従う', () => {
    const balance: Balance = {
      ...BALANCE,
      spells: {
        ...BALANCE.spells,
        miyaburu: { ...BALANCE.spells.miyaburu, learnAfterClears: 2 },
      },
    }
    expect(learnedSpells(1, balance)).toEqual(['iyashi', 'mamorinotate'])
  })
})

describe('解放済みのエリア（4.11）', () => {
  const area = (id: string, order: number): Area => ({
    id,
    order,
    name: id,
    theme: ['ikimono'],
    stages: [
      {
        zakoCount: 4,
        monsterIds: ['a'],
        missions: [
          { kind: 'noMiss' },
          { kind: 'quick', questions: 9 },
          { kind: 'combo', combo: 2 },
        ],
      },
    ],
    bossId: 'b',
  })
  const areas = [area('sea', 2), area('forest', 1), area('desert', 3)]

  it('最初のエリアだけが開いていて、クリアすると次が開く', () => {
    expect(unlockedAreaIds(areas, [])).toEqual(['forest'])
    expect(unlockedAreaIds(areas, ['forest'])).toEqual(['forest', 'sea'])
    expect(unlockedAreaIds(areas, ['forest', 'sea'])).toEqual(['forest', 'sea', 'desert'])
  })
})
