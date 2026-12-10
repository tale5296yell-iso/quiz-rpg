import { describe, expect, it } from 'vitest'
import type { Area } from '../data/schema.ts'
import { BALANCE, type Balance } from './balance.ts'
import {
  learnedSpells,
  levelFromExp,
  levelProgress,
  nextLevelExp,
  playerLevel,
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

  it('最大HP = 24 + 6 ×（Lv − 1）、最大MP = 5 +（Lv − 1）', () => {
    expect(playerLevel(0, balance)).toEqual({ level: 1, maxHp: 24, maxMp: 5 })
    expect(playerLevel(22, balance)).toEqual({ level: 3, maxHp: 36, maxMp: 7 })
    expect(playerLevel(70, balance)).toEqual({ level: 5, maxHp: 48, maxMp: 9 })
  })

  it('次のレベルに必要な経験値（上限なら null）', () => {
    expect(nextLevelExp(1, balance)).toBe(10)
    expect(nextLevelExp(10, balance)).toBeNull()
  })
})

describe('呪文の習得（4.8、M2 の D12）', () => {
  it('Lv1 でいやし、Lv2 でみやぶる、Lv3 でふたつけし', () => {
    expect(learnedSpells(1, BALANCE)).toEqual(['iyashi'])
    expect(learnedSpells(2, BALANCE)).toEqual(['iyashi', 'miyaburu'])
    expect(learnedSpells(3, BALANCE)).toEqual(['iyashi', 'miyaburu', 'futatsukeshi'])
  })

  it('v0.3 の呪文も習得する（M15 で実装した。よびなおし Lv6・まもりのたて Lv10）', () => {
    expect(learnedSpells(5, BALANCE)).toEqual(['iyashi', 'miyaburu', 'futatsukeshi', 'hinotama'])
    expect(learnedSpells(10, BALANCE)).toEqual([
      'iyashi',
      'miyaburu',
      'futatsukeshi',
      'hinotama',
      'yobinaoshi',
      'mamorinotate',
    ])
    expect(spellsLearnedBetween(5, 10, BALANCE)).toEqual(['yobinaoshi', 'mamorinotate'])
  })

  it('レベルの表は Lv15 まで（M15 の D3）。今のレベルの中の進み', () => {
    expect(BALANCE.expTable).toHaveLength(15)
    expect(levelFromExp(10_000, BALANCE)).toBe(15)
    expect(levelProgress(300, BALANCE)).toBe(0)
    expect(levelProgress(340, BALANCE)).toBeCloseTo(0.5)
    expect(levelProgress(10_000, BALANCE)).toBe(1)
  })

  it('レベルが上がったときに、新しく習得する呪文', () => {
    expect(spellsLearnedBetween(1, 3, BALANCE)).toEqual(['miyaburu', 'futatsukeshi'])
    expect(spellsLearnedBetween(2, 2, BALANCE)).toEqual([])
  })

  it('差し替えた balance の習得レベルに従う', () => {
    const balance: Balance = {
      ...BALANCE,
      spells: { ...BALANCE.spells, miyaburu: { ...BALANCE.spells.miyaburu, learnLevel: 4 } },
    }
    expect(learnedSpells(3, balance)).toEqual(['iyashi', 'futatsukeshi'])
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
