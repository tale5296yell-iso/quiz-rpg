// おもちゃの国（M31）。道中の話し手と出現場所の照合は src/text/story.test.ts で行う。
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
const toyland = area('toyland')
const temple = area('seatemple')
const zako = areaZakoIds(toyland)
const rare = areaRareIds(toyland)
const training = areaTrainingIds(toyland)
const roster = [...zako, toyland.bossId, ...rare].map(monster)

describe('おもちゃの国（M31）', () => {
  it('9面それぞれの道で4〜5戦。目安Lvと王冠3つがある', () => {
    expect(toyland.order).toBe(12)
    expect(toyland.theme).toEqual(['nazonazo', 'norimono'])
    expect(toyland.stages.map((s) => s.fields)).toEqual(
      [1, 5, 6, 2, 7, 8, 3, 9, 4].map((n) => [`toyland-field-${n}`]),
    )
    expect(toyland.stages.map((s) => s.zakoCount)).toEqual([5, 4, 4, 5, 4, 4, 4, 5, 4])
    expect(toyland.stages[2]?.monsterIds[0]).toBe('kurumimi-toyland')
    expect(toyland.stages[5]?.monsterIds[0]).toBe('achibashi-toyland')
    for (const stage of toyland.stages) {
      expect(stage.name).toBeTruthy()
      expect(stage.monsterIds.length).toBeGreaterThanOrEqual(stage.zakoCount)
      expect(new Set(stage.monsterIds).size).toBe(stage.monsterIds.length)
      expect(stage.missions).toHaveLength(3)
      expect(stage.guide).toBeDefined()
    }
  })

  it('ランク3のザコ13種・ぬし・レア。弱点・得意・技・体格は顔ぶれ表どおり', () => {
    expect(zako).toHaveLength(13)
    expect(zako.filter((id) => toyland.theme.includes(monster(id).weakness))).toHaveLength(6)
    expect(toyland.bossId).toBe('nikoperi-toyland')
    expect(rare).toEqual(['merigo-toyland'])
    for (const m of roster) {
      expect(m.id).toBe(`${m.baseId}-toyland`)
      expect(m.art.image).toBe(m.baseId)
      expect(index.rankById.get(m.id)).toBe(3)
    }
    expect(roster.map((m) => [m.baseId, m.weakness, m.favorite, m.skill, m.hpType])).toEqual([
      ['pandama', 'nazonazo', 'geijutsu', 'favoriteCall', 'frail'],
      ['komarisu', 'sports', 'sansu', 'starUp', 'frail'],
      ['ahiruppu', 'norimono', 'kotoba', 'quickRead', 'normal'],
      ['pazushima', 'nazonazo', 'chiri', 'steadyDouble', 'normal'],
      ['tsumikoara', 'sansu', 'ikimono', 'chain', 'sturdy'],
      ['kendawani', 'norimono', 'eigo', 'revive', 'normal'],
      ['kurumimi', 'nazonazo', 'sports', 'quickRead', 'frail'],
      ['banegaeru', 'rika', 'sports', 'double', 'normal'],
      ['kishabu', 'norimono', 'tabemono', 'cheer', 'sturdy'],
      ['achibashi', 'chiri', 'norimono', 'endure', 'sturdy'],
      ['burikinaito', 'eigo', 'rekishi', 'endure', 'sturdy'],
      ['tekagezaru', 'ikimono', 'kotoba', 'chain', 'normal'],
      ['tsugihagi', 'kotoba', 'rika', 'cover', 'sturdy'],
      ['nikoperi', 'rika', 'nazonazo', 'surpriseBox', 'sturdy'],
      ['merigo', 'geijutsu', 'norimono', 'expUp', 'frail'],
    ])
  })

  it('力をためるのは最終面のハギグマとニコペリだけ。全体攻撃はニコペリだけ', () => {
    const bear = 'tsugihagi-toyland'
    const all = [...roster, ...training.map(monster)]
    expect(toyland.stages.flatMap((s, i) => (s.monsterIds.includes(bear) ? [i + 1] : []))).toEqual([
      9,
    ])
    expect(all.filter((m) => m.charge).map((m) => m.id)).toEqual([bear, toyland.bossId])
    expect(all.filter((m) => m.sweep).map((m) => m.id)).toEqual([toyland.bossId])
  })

  it('修行は3段階。経験値は修行の3段目よりレアの方が多い', () => {
    expect(training).toEqual(['training1-toyland', 'training2-toyland', 'training3-toyland'])
    const exp = [...training, ...rare].map((id) => defeatExp(monster(id), toyland, BALANCE))
    expect(exp.every((e, i) => e > (exp[i - 1] ?? 0))).toBe(true)
  })

  it.each(DIFFICULTIES)(
    '最終面の4匹とぬしのHP×攻撃力は前章を超え、1.5倍以内（%s）',
    (difficulty) => {
      const power = (id: string) => {
        const { hp, attack } = enemyStats(monster(id), difficulty, BALANCE)
        return hp * attack
      }
      const last = (a: Area) => {
        const stage = a.stages.at(-1)
        if (!stage) throw new Error(a.id)
        return (
          (stage.monsterIds.reduce((sum, id) => sum + power(id), 0) * stage.zakoCount) /
          stage.monsterIds.length
        )
      }
      for (const ratio of [
        last(toyland) / last(temple),
        power(toyland.bossId) / power(temple.bossId),
      ]) {
        expect(ratio).toBeGreaterThan(1)
        expect(ratio).toBeLessThanOrEqual(1.5)
      }
    },
  )
})
