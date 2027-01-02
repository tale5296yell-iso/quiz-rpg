// 案Bの通し比較と同じ基礎値・難易度補正を使う。テストの期待値は調整表から独立に計算する。
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { enemyStats } from '../src/game/enemy.ts'
import { areaRareIds, areaTrainingIds, areaZakoIds, isLastStage } from '../src/game/stages.ts'
import { DIFFICULTIES } from '../src/game/types.ts'

const { content } = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
if (content === null) throw new Error('本番のコンテンツが読めません')
const byId = new Map(content.monsters.map((m) => [m.id, m]))

// エリア、通常・レア・修行の百分率、のんびり・ふつう・ちょうせんのぬしの [HP, 反撃]
const table = [
  ['forest', 105, [22, 5], [86, 9], [96, 10]],
  ['cave', 148, [107, 7], [263, 15], [284, 16]],
  ['ruins', 187, [114, 9], [328, 20], [341, 21]],
  ['fruit', 225, [174, 11], [474, 21], [507, 23]],
  ['snow', 258, [192, 12], [551, 23], [612, 25]],
  ['festival', 300, [289, 18], [911, 30], [1050, 32]],
  ['factory', 345, [358, 19], [1132, 31], [1298, 33]],
  ['observatory', 390, [536, 26], [1696, 38], [1840, 39]],
  ['library', 450, [680, 28], [2162, 38], [2343, 39]],
  ['volcano', 520, [870, 30], [2563, 39], [3018, 39]],
  ['seatemple', 600, [995, 33], [2750, 44], [3300, 45]],
  ['toyland', 690, [1080, 35], [3200, 46], [3720, 48]],
  ['skytemple', 660, [1170, 39], [3660, 51], [4230, 54]],
  ['ice', 700, [1320, 40], [4130, 54], [4820, 57]],
  ['darkforest', 760, [1520, 41], [4700, 57], [5500, 60]],
  ['castle', 835, [1733, 41], [8400, 68], [10800, 70]],
] as const

describe('案Bの敵の強さと王冠', () => {
  it('全員がエリアの敵表に含まれ、ぬしのみ専用の最終値が決まる', () => {
    const ids = content.areas.flatMap((area) => [
      ...areaZakoIds(area),
      ...areaRareIds(area),
      ...areaTrainingIds(area),
      area.bossId,
    ])
    expect(new Set(ids)).toEqual(new Set(byId.keys()))
    expect(Object.keys(BALANCE.bossStats).sort()).toEqual(content.areas.map((a) => a.bossId).sort())
    expect(Object.keys(BALANCE.enemyHpPercent).sort()).toEqual(
      content.areas.map((a) => a.id).sort(),
    )
  })

  it('のんびりのぬしを強くしても、★1〜5の抽選比率は変えない', () => {
    expect(BALANCE.difficultyWeights.relaxed).toEqual([70, 20, 7, 2, 1])
  })

  for (const [key, percent, relaxed, normal, challenge] of table) {
    it(key, () => {
      const area = content.areas.find((a) => a.id === key)
      if (!area) throw new Error(key)
      const boss = byId.get(area.bossId)
      if (!boss) throw new Error(area.bossId)
      for (const difficulty of DIFFICULTIES) {
        const [hp, attack] = { relaxed, normal, challenge }[difficulty]
        expect(enemyStats(boss, difficulty, BALANCE)).toEqual({ hp, attack })
      }
      for (const id of [...areaZakoIds(area), ...areaRareIds(area), ...areaTrainingIds(area)]) {
        const m = byId.get(id)
        if (!m) throw new Error(id)
        expect(m.id).toBe(`${m.baseId}-${area.id}`)
        const base = Math.round((m.hp * percent) / 100)
        const easy = key === 'forest' ? Math.round((m.hp * 94) / 100) : base
        expect(enemyStats(m, 'relaxed', BALANCE), id).toEqual({
          hp: Math.ceil((easy * 82) / 100),
          attack: Math.round((m.attack * 105) / 100),
        })
        expect(enemyStats(m, 'normal', BALANCE), id).toEqual({
          hp: Math.ceil((base * 15) / 10),
          attack: Math.ceil((m.attack * 22) / 10),
        })
        expect(enemyStats(m, 'challenge', BALANCE), id).toEqual({
          hp: Math.ceil((base * 18) / 10),
          attack: Math.ceil((m.attack * 24) / 10),
        })
      }
    })
  }

  it('コンボとジャンル数の王冠は、毎回一撃でも戦闘数が足りる（最終ステージはぬし込み）', () => {
    for (const area of content.areas) {
      area.stages.forEach((stage, i) => {
        const battles = stage.zakoCount + Number(isLastStage(area, i))
        for (const m of stage.missions) {
          if (m.kind === 'combo') expect(m.combo).toBeLessThanOrEqual(battles)
          if (m.kind === 'variety') expect(m.count).toBeLessThanOrEqual(battles)
        }
      })
    }
  })
})
