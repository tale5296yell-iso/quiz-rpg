import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Area } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { enemyStats } from '../src/game/enemy.ts'
import { defeatExp } from '../src/game/growth.ts'
import { areaRareIds, areaTrainingIds, areaZakoIds } from '../src/game/stages.ts'
import { DIFFICULTIES } from '../src/game/types.ts'

const { content, issues } = parseContent(readRawContent(resolve('src/data')).raw, {
  balance: BALANCE,
})
if (!content) throw new Error(JSON.stringify(issues.filter((i) => i.level === 'error')))
const { index } = createGameContext(content, BALANCE)
function area(id: string) {
  const value = index.areaById.get(id)
  if (!value) throw new Error(id)
  return value
}
function monster(id: string) {
  const value = index.monsterById.get(id)
  if (!value) throw new Error(id)
  return value
}
const chapters = [
  {
    id: 'skytemple',
    previous: 'toyland',
    order: 13,
    theme: ['geijutsu', 'ikimono', 'sports'],
    speakers: ['soratsubame', 'haneuma', 'kondoru', 'kumoryu'],
    boss: 'amatsubasa',
    skill: 'tailwind',
  },
  {
    id: 'ice',
    previous: 'skytemple',
    order: 14,
    theme: ['eigo', 'kotoba'],
    speakers: ['yoroipen', 'tateazarashi', 'fubukizuno', 'ookiba'],
    boss: 'shizukazuno',
    skill: 'iceHeart',
  },
  {
    id: 'darkforest',
    previous: 'ice',
    order: 15,
    theme: [],
    speakers: ['yamineko', 'kitsunebi', 'kinoshishi', 'kokejika'],
    boss: 'shizumori',
    skill: 'shadowHide',
  },
  {
    id: 'castle',
    previous: 'darkforest',
    order: 16,
    theme: [],
    speakers: ['gagoyagi', 'hihiban', 'mantowashi', 'shirozou'],
    boss: 'maou',
    skill: 'honki',
  },
]

it('第12章までの92面・通常339戦に、32面・通常140戦を加える', () => {
  const stages = (through: number) =>
    content.areas.filter((a) => a.order <= through).flatMap((a) => a.stages)
  for (const [order, count, battles] of [
    [12, 92, 339],
    [15, 116, 444],
    [16, 124, 479],
  ] as const) {
    expect(stages(order)).toHaveLength(count)
    expect(stages(order).reduce((n, s) => n + s.zakoCount, 0)).toBe(battles)
  }
})

it('魔王の城は第2～8面の先頭に話し手を配置。魔王はためた一撃を繰り出す', () => {
  const castle = area('castle')
  expect(castle.stages.map((s) => monster(s.monsterIds[0] ?? '').baseId)).toEqual([
    'gagoyagi',
    'rappagaeru',
    'hihiban',
    'hatanoshishi',
    'mantowashi',
    'tatesai',
    'shirozou',
    'kanmurijishi',
  ])
  expect(monster(castle.bossId).charge).toBe(true)
})

it('魔王戦はのんびりの目安を保ち、ふつう・ちょうせんは育成後のレベルを案内する', () => {
  expect(area('castle').stages.at(-1)?.guide).toEqual({ relaxed: 40, normal: 46, challenge: 48 })
})

describe.each(chapters)(
  '第$order章（$id）',
  ({ id, previous, order, theme, speakers, boss, skill }) => {
    const chapter = area(id)
    const zako = areaZakoIds(chapter)
    const rare = areaRareIds(chapter)
    const training = areaTrainingIds(chapter)
    it('8面で各4～5戦。目安Lv・王冠3つ・専用の道があり、奇数面では予定の相手を先頭に配置', () => {
      expect(chapter.order).toBe(order)
      expect(chapter.stages.map((s) => s.zakoCount)).toEqual([5, 4, 4, 5, 4, 5, 4, 4])
      chapter.stages.forEach((s, i) => {
        expect(s.fields).toEqual([`${id}-field-${i + 1}`])
        expect(s.monsterIds.length).toBeGreaterThanOrEqual(s.zakoCount)
        expect(new Set(s.monsterIds).size).toBe(s.monsterIds.length)
        expect(s.missions).toHaveLength(3)
        expect(s.guide).toBeDefined()
        if (i % 2 === 0) expect(s.monsterIds[0]).toBe(`${speakers[i / 2]}-${id}`)
      })
    })
    it('12種の道中の仲間・ぬし・レアはランク4。闇の森と魔王の城では11ジャンルすべてが弱点に出る', () => {
      expect(zako).toHaveLength(12)
      expect(chapter.theme).toEqual(theme)
      const weaknesses = zako.map((id) => monster(id).weakness)
      if (id === 'darkforest' || id === 'castle') expect(new Set(weaknesses).size).toBe(11)
      else expect(weaknesses.filter((w) => theme.includes(w))).toHaveLength(5)
      expect(rare).toHaveLength(1)
      expect(chapter.bossId).toBe(`${boss}-${id}`)
      expect(monster(chapter.bossId).skill).toBe(skill)
      for (const m of [...zako, chapter.bossId, ...rare].map(monster)) {
        expect(m.id).toBe(`${m.baseId}-${id}`)
        expect(m.art.image).toBe(m.baseId)
        expect(index.rankById.get(m.id)).toBe(4)
      }
    })
    it('修行は3段階で、経験値はレアより少ない', () => {
      expect(training).toEqual([1, 2, 3].map((n) => `training${n}-${id}`))
      const exp = [...training, ...rare].map((key) => defeatExp(monster(key), chapter, BALANCE))
      expect(exp.every((e, i) => e > (exp[i - 1] ?? 0))).toBe(true)
    })
    it.each(DIFFICULTIES)(
      '最終面のHP×攻撃力の伸びは1.5倍以内、ふつう・ちょうせんの魔王のみ2～2.5倍（%s）',
      (difficulty) => {
        const power = (key: string) => {
          const { hp, attack } = enemyStats(monster(key), difficulty, BALANCE)
          return hp * attack
        }
        const last = (a: Area) => {
          const stage = a.stages.at(-1)
          if (!stage) throw new Error(a.id)
          return (
            (stage.monsterIds.reduce((sum, key) => sum + power(key), 0) * stage.zakoCount) /
            stage.monsterIds.length
          )
        }
        const prev = area(previous)
        const stageRatio = last(chapter) / last(prev)
        expect(stageRatio).toBeGreaterThan(1)
        expect(stageRatio).toBeLessThanOrEqual(1.5)
        const bossRatio = power(chapter.bossId) / power(prev.bossId)
        if (id === 'castle' && difficulty !== 'relaxed') {
          expect(bossRatio).toBeGreaterThanOrEqual(2)
          expect(bossRatio).toBeLessThanOrEqual(2.5)
        } else {
          expect(bossRatio).toBeGreaterThan(1)
          expect(bossRatio).toBeLessThanOrEqual(1.5)
        }
      },
    )
  },
)
