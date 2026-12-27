// 海の底の神殿（M30）。会話のない2面と2体を追加した試作。
// バランスの比較は、エリア補正と難易度補正を含む戦闘時の値で行う（design.md 4.4）。
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Area } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { enemyStats } from '../src/game/enemy.ts'
import { newSave } from '../src/game/save.ts'
import { areaRareIds, areaTrainingIds, areaZakoIds } from '../src/game/stages.ts'
import { DIFFICULTIES } from '../src/game/types.ts'
import { MAP_UPCOMING } from '../src/text/screens.ts'
import { areaOpenTip, mapSpots, pendingAreaOpen } from '../src/ui/view/mapView.ts'

const read = readRawContent(resolve('src/data'))
const parsed = parseContent(read.raw, { balance: BALANCE })
const content = parsed.content
if (content === null)
  throw new Error(JSON.stringify(parsed.issues.filter((i) => i.level === 'error')))

function monster(id: string) {
  const m = content?.monsters.find((m) => m.id === id)
  if (!m) throw new Error(id)
  return m
}
function area(id: string) {
  const a = content?.areas.find((a) => a.id === id)
  if (!a) throw new Error(id)
  return a
}

const temple = area('seatemple')
const volcano = area('volcano')
const zako = areaZakoIds(temple)
const rare = areaRareIds(temple)
const training = areaTrainingIds(temple)
const all = [...zako, temple.bossId, ...rare, ...training].map(monster)

describe('海の底の神殿（M30）', () => {
  it('問題ファイルの外にエラー・警告がない', () => {
    expect(read.errors).toEqual([])
    expect(parsed.issues.filter((i) => !i.where.startsWith('questions/'))).toEqual([])
  })

  it('11番目の土地。9面で各4〜5戦。道の絵・王冠・目安Lvがそろう', () => {
    expect(temple.order).toBe(11)
    expect(temple.theme).toEqual(['ikimono', 'rekishi'])
    expect(temple.art).toEqual({ boss: 'seatemple-lair', sheet: 'sheet-seatemple' })
    expect(temple.stages.map((s) => s.fields)).toEqual(
      [1, 2, 5, 6, 7, 8, 3, 9, 4].map((n) => [`seatemple-field-${n}`]),
    )
    expect(temple.stages.map((s) => s.zakoCount)).toEqual([4, 4, 4, 5, 4, 4, 4, 5, 4])
    expect(temple.stages[2]?.monsterIds[0]).toBe('yuragon-seatemple')
    expect(temple.stages[5]?.monsterIds[0]).toBe('mobakajiki-seatemple')
    for (const s of temple.stages) {
      expect(s.name).toBeTruthy()
      expect(s.monsterIds.length).toBeGreaterThanOrEqual(s.zakoCount)
      expect(new Set(s.monsterIds).size).toBe(s.monsterIds.length)
      expect(s.missions).toHaveLength(3)
      expect(s.guide).toBeDefined()
    }
  })

  it('ザコ13種・ぬし・レアの順で、姿・弱点・得意・技の型・体格が顔ぶれ表どおり', () => {
    expect(zako).toHaveLength(13)
    expect(zako.filter((id) => temple.theme.includes(monster(id).weakness))).toHaveLength(6)
    expect(temple.bossId).toBe('tamategame-seatemple')
    expect(rare).toEqual(['hikariruka-seatemple'])
    expect(
      [...zako, temple.bossId, ...rare].map((id) => {
        const m = monster(id)
        expect(id).toBe(`${m.baseId}-seatemple`)
        expect(m.art.image).toBe(m.baseId)
        return [m.baseId, m.weakness, m.favorite, m.skill, m.hpType]
      }),
    ).toEqual([
      ['chinana', 'ikimono', 'kotoba', 'favoriteCall', 'frail'],
      ['otoshigon', 'rekishi', 'ikimono', 'quickRead', 'frail'],
      ['eimon', 'ikimono', 'geijutsu', 'chain', 'normal'],
      ['ammonan', 'rekishi', 'sansu', 'cover', 'sturdy'],
      ['kaigaraika', 'sansu', 'norimono', 'double', 'normal'],
      ['yuragon', 'ikimono', 'geijutsu', 'cheer', 'normal'],
      ['kadoban', 'kotoba', 'rekishi', 'revive', 'sturdy'],
      ['mozahirame', 'rekishi', 'chiri', 'endure', 'sturdy'],
      ['kabutozame', 'eigo', 'sports', 'double', 'normal'],
      ['mobakajiki', 'sports', 'norimono', 'double', 'normal'],
      ['ryugu', 'geijutsu', 'nazonazo', 'steadyDouble', 'frail'],
      ['shionone', 'norimono', 'ikimono', 'starUp', 'frail'],
      ['shachigane', 'chiri', 'rika', 'cover', 'sturdy'],
      ['tamategame', 'chiri', 'tabemono', 'waveWall', 'sturdy'],
      ['hikariruka', 'nazonazo', 'eigo', 'shards', 'frail'],
    ])
  })

  it('最終ステージのシャチガネとタマテガメがためる。全体攻撃はぬしだけ', () => {
    const orca = 'shachigane-seatemple'
    expect(temple.stages.flatMap((s, i) => (s.monsterIds.includes(orca) ? [i + 1] : []))).toEqual([
      9,
    ])
    expect(all.filter((m) => m.charge).map((m) => m.id)).toEqual([orca, temple.bossId])
    expect(all.filter((m) => m.sweep).map((m) => m.id)).toEqual([temple.bossId])
  })

  it('修行の3段でHP・経験値が増えていく', () => {
    expect(training).toEqual(['training1-seatemple', 'training2-seatemple', 'training3-seatemple'])
    const forms = training.map(monster)
    for (const [i, m] of forms.entries()) {
      const next = forms[i + 1]
      if (!next) continue
      expect(m.exp).toBeLessThan(next.exp)
      expect(m.hp).toBeLessThan(next.hp)
    }
  })

  it.each(DIFFICULTIES)(
    '最終の4匹とぬしのHP×攻撃力が火山より増え、各1.5倍以内（%s）',
    (difficulty) => {
      const power = (id: string) => {
        const stats = enemyStats(monster(id), difficulty, BALANCE)
        return stats.hp * stats.attack
      }
      const last = (a: Area) => {
        const stage = a.stages.at(-1)
        if (!stage) throw new Error(a.id)
        return (
          (stage.monsterIds.reduce((sum, id) => sum + power(id), 0) * stage.zakoCount) /
          stage.monsterIds.length
        )
      }
      for (const [before, after] of [
        [last(volcano), last(temple)],
        [power(volcano.bossId), power(temple.bossId)],
      ] as const) {
        expect(after).toBeGreaterThan(before)
        expect(after).toBeLessThanOrEqual(1.5 * before)
      }
    },
  )

  it('火山のクリアで開通し、以前からクリア済みなら最初の1回だけ知らせる', () => {
    expect(Object.keys(MAP_UPCOMING)).not.toContain(temple.id)
    const save = newSave({
      id: 'p',
      now: 0,
      name: 'テスト',
      difficulty: 'relaxed',
      display: 'kanji',
    })
    const spots = (s: typeof save) => mapSpots(content.areas, content.art, s, {})
    const cleared = content.areas.filter((a) => a.order < temple.order).map((a) => a.id)
    const before = {
      ...save,
      progress: { ...save.progress, clearedAreaIds: cleared.filter((id) => id !== volcano.id) },
    }
    expect(spots(before).find((s) => s.id === temple.id)?.playable).toBe(false)
    const after = {
      ...save,
      progress: { ...save.progress, clearedAreaIds: cleared },
      records: Object.fromEntries(cleared.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
    }
    expect(spots(after).find((s) => s.id === temple.id)?.playable).toBe(true)
    expect(pendingAreaOpen(spots(after), after)?.id).toBe(temple.id)
    const seen = { ...after, tutorial: { ...save.tutorial, seenTips: [areaOpenTip(temple.id)] } }
    expect(pendingAreaOpen(spots(seen), seen)).toBeNull()
  })
})
