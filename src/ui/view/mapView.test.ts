// 冒険の地図の判断（M10 の D1・D5・C2）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { areaMonsterIds } from '../../game/stages.ts'
import { areaSheet, mapSpots, nextGoal } from './mapView.ts'

const ctx = fixtureContext('full')
const forest = ctx.content.areas[0] as Area
const UPCOMING = { cave: 'どうくつ', desert: 'さばく' }
const MAP: ArtCatalog = {
  monsters: {},
  backdrops: {
    m: {
      kind: 'map',
      aspect: 0.5625,
      spots: [
        { area: 'forest', x: 0.2, y: 0.9 },
        { area: 'cave', x: 0.7, y: 0.7 },
        { area: 'desert', x: 0.3, y: 0.5 },
      ],
    },
  },
}

const cleared = (save: Save): Save => ({
  ...save,
  progress: { ...save.progress, clearedAreaIds: ['forest'] },
})
const spots = (save: Save, catalog: ArtCatalog = MAP) =>
  mapSpots(ctx.content.areas, catalog, save, UPCOMING)
const marksOf = (save: Save, id: string) => spots(save).find((s) => s.id === id)?.marks

describe('mapSpots（入り口の印）', () => {
  it('クリア前：森に いまここ、先は錠。いまここ は1か所だけ', () => {
    const s = spots(veteran())
    expect(s.map((x) => x.id)).toEqual(['forest', 'cave', 'desert'])
    expect(s.filter((x) => x.marks.here).map((x) => x.id)).toEqual(['forest'])
    expect(marksOf(veteran(), 'cave')).toMatchObject({ locked: true, soon: false })
    // 1つ前（洞窟）が まだ作っていないエリアなら、ない ぬしを探させない
    expect(s.find((x) => x.id === 'desert')?.prevName).toBeNull()
    expect(s.find((x) => x.id === 'cave')?.prevName).toBe(forest.name)
  })

  it('クリア後・run なし：森は「旗＋いまここ」、洞窟は じゅんびちゅう、その先は錠（計画レビューの必須）', () => {
    const save = cleared(veteran())
    expect(marksOf(save, 'forest')).toMatchObject({ here: true, flag: true, locked: false })
    expect(marksOf(save, 'cave')).toMatchObject({ soon: true, locked: false, here: false })
    expect(marksOf(save, 'desert')).toMatchObject({ locked: true, soon: false })
  })

  it('クリア後・run あり：run のエリアに いまここ', () => {
    const save = enter(cleared(veteran()), ctx)
    expect(marksOf(save, 'forest')).toMatchObject({ here: true, flag: true })
    expect(spots(save).filter((x) => x.marks.here)).toHaveLength(1)
  })

  it('地図がなければ（fixtures）、エリアを order の順に並べ、位置は null', () => {
    const s = spots(veteran(), { monsters: {}, backdrops: {} })
    expect(s.map((x) => [x.id, x.pos])).toEqual([['forest', null]])
    expect(s[0]?.marks.here).toBe(true)
  })
})

describe('areaSheet（入り口の窓）', () => {
  const sheetOf = (save: Save, id: string) => {
    const spot = spots(save).find((s) => s.id === id)
    if (spot === undefined) throw new Error(id)
    return areaSheet(spot)
  }

  it('遊べる入り口は窓を出さない（ステージ一覧へ切り替える。M13 の D4）', () => {
    expect(sheetOf(veteran(), 'forest')).toBeNull()
    expect(sheetOf(enter(veteran(), ctx), 'forest')).toBeNull()
    expect(sheetOf(cleared(veteran()), 'forest')).toBeNull()
  })

  it('じゅんびちゅう と 錠（前のエリアの名前）', () => {
    expect(sheetOf(cleared(veteran()), 'cave')).toEqual({ kind: 'soon', name: 'どうくつ' })
    expect(sheetOf(veteran(), 'cave')).toEqual({
      kind: 'locked',
      name: 'どうくつ',
      prevName: forest.name,
    })
  })
})

describe('nextGoal（つぎの目標。D5）', () => {
  const allIds = areaMonsterIds(forest)
  const withBestiary = (status: 'met' | 'weaknessKnown', exp: number): Save => ({
    ...veteran(exp),
    bestiary: Object.fromEntries(allIds.map((id) => [id, { status, defeated: 1 }])),
  })

  it('図鑑 → 弱点 → 呪文 → まだのステージ → ボス → 記録 の順（M13 の D4）', () => {
    expect(nextGoal(veteran(), forest, ctx)).toEqual({ kind: 'zukan', left: allIds.length })
    expect(nextGoal(withBestiary('met', 0), forest, ctx)).toEqual({
      kind: 'weakness',
      left: allIds.length,
    })
    expect(nextGoal(withBestiary('weaknessKnown', 0), forest, ctx).kind).toBe('spell')
    const full = withBestiary('weaknessKnown', 100_000)
    expect(nextGoal(full, forest, ctx)).toEqual({ kind: 'stage', index: 0 })
    const rec = {
      clears: 1,
      bestCombo: 3,
      fewestQuestions: 4,
      noDamageClear: false,
      missions: [],
    }
    const stagesDone: Save = {
      ...full,
      records: {
        forest: {
          clears: 1,
          stages: { '0': rec, '1': rec },
          boss: { ...rec, fewestQuestions: null },
        },
      },
    }
    expect(nextGoal(stagesDone, forest, ctx)).toEqual({ kind: 'boss' })
    const allDone: Save = {
      ...full,
      records: {
        forest: { clears: 1, stages: { '0': rec, '1': rec }, boss: { ...rec, bestCombo: 7 } },
      },
    }
    expect(nextGoal(allDone, forest, ctx)).toEqual({ kind: 'record', bestCombo: 7 })
  })
})
