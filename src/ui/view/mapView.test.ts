// 冒険の地図の判断（M10 の D1・D5・C2、M14 の D2・D5〜D8）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, veteran } from '../../../tests/fixtures/play.ts'
import { backdropFile } from '../../data/art.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import { areaMonsterIds } from '../../game/stages.ts'
import {
  areaSheet,
  fogEdge,
  labelSide,
  mapLayout,
  mapPointPos,
  mapSpots,
  menuBackdropUrl,
  nextGoal,
  tileLoadOrder,
  traveledRoads,
  worldMap,
} from './mapView.ts'

const ctx = fixtureContext('full')
const forest = ctx.content.areas[0] as Area
const UPCOMING = { cave: 'どうくつ', ruins: 'いせき' }
/** タイル2枚（どちらも幅1・高さ2）。上のタイルを 0.1 重ねる → 地図の高さ 2 + 2 − 0.2 = 3.8 */
const MAP: ArtCatalog = {
  monsters: {},
  backdrops: {
    t1: { kind: 'mapTile', aspect: 0.5, widths: [1000, 500] },
    t2: { kind: 'mapTile', aspect: 0.5, widths: [1000, 500] },
    m: {
      kind: 'map',
      tiles: ['t1', 't2'],
      overlap: 0.1,
      spots: [
        { area: 'forest', tile: 0, x: 0.2, y: 0.9 },
        { area: 'cave', tile: 0, x: 0.7, y: 0.3 },
        { area: 'ruins', tile: 1, x: 0.3, y: 0.5 },
      ],
      road: [
        [{ tile: 0, x: 0.5, y: 0.6 }],
        [
          { tile: 1, x: 0.5, y: 0.95 },
          { tile: 0, x: 0.5, y: 0.05 },
        ],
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
    expect(s.map((x) => x.id)).toEqual(['forest', 'cave', 'ruins'])
    expect(s.filter((x) => x.marks.here).map((x) => x.id)).toEqual(['forest'])
    expect(marksOf(veteran(), 'cave')).toMatchObject({ locked: true, soon: false })
    // 1つ前（洞窟）が まだ作っていないエリアなら、ない ぬしを探させない
    expect(s.find((x) => x.id === 'ruins')?.prevName).toBeNull()
    expect(s.find((x) => x.id === 'cave')?.prevName).toBe(forest.name)
  })

  it('クリア後・run なし：森は「旗＋いまここ」、洞窟は じゅんびちゅう、その先は錠（計画レビューの必須）', () => {
    const save = cleared(veteran())
    expect(marksOf(save, 'forest')).toMatchObject({ here: true, flag: true, locked: false })
    expect(marksOf(save, 'cave')).toMatchObject({ soon: true, locked: false, here: false })
    expect(marksOf(save, 'ruins')).toMatchObject({ locked: true, soon: false })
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

describe('mapLayout・mapPointPos（タイルを積む。M14 の D2）', () => {
  const map = worldMap(MAP)
  const layout = map === null ? null : mapLayout(MAP, map.backdrop)
  it('下から積み、上のタイルの下のふちを重ねる', () => {
    expect(layout?.height).toBeCloseTo(3.8)
    expect(layout?.tiles.map((t) => t.name)).toEqual(['t1', 't2'])
    // 上のタイル（t2）は上の端から、下のタイル（t1）は 2 − 0.2 = 1.8 から
    expect(layout?.tiles[1]).toMatchObject({ top: 0, fade: expect.closeTo(0.2) })
    expect(layout?.tiles[0]).toMatchObject({ top: expect.closeTo(1.8), fade: 0 })
  })
  it('タイルの中の点を地図全体の割合に直す', () => {
    if (layout === null) throw new Error('形がない')
    const pos = mapPointPos(layout, { tile: 0, x: 0.2, y: 0.5 })
    expect(pos?.[0]).toBe(0.2)
    expect(pos?.[1]).toBeCloseTo((1.8 + 1) / 3.8)
    expect(mapPointPos(layout, { tile: 5, x: 0, y: 0 })).toBeNull()
  })
  it('タイルの背景がなければ null', () => {
    if (map === null) throw new Error('地図がない')
    expect(mapLayout({ ...MAP, backdrops: { m: map.backdrop } }, map.backdrop)).toBeNull()
  })
  it('読む順：見せたい高さに近いタイルから', () => {
    if (layout === null) throw new Error('形がない')
    expect(tileLoadOrder(layout, 0.9)).toEqual([0, 1])
    expect(tileLoadOrder(layout, 0.1)).toEqual([1, 0])
  })
})

describe('fogEdge（霧のとばりの境目。計画レビューの必須2）', () => {
  const edgeId = (save: Save, areas: readonly Area[] = ctx.content.areas) => {
    const s = mapSpots(areas, MAP, save, UPCOMING)
    const y = fogEdge(s)
    return s.find((x) => x.pos?.[1] === y)?.id ?? null
  }
  it('森をクリアしていない：洞窟（錠）から上', () => {
    expect(edgeId(veteran())).toBe('cave')
  })
  it('森をクリアした：洞窟は じゅんびちゅう で霧の外、遺跡から上', () => {
    expect(edgeId(cleared(veteran()))).toBe('ruins')
  })
  it('洞窟に中身がある（M16 相当）・森をクリアしていない：洞窟は錠で霧の中', () => {
    const cave: Area = { ...forest, id: 'cave', order: 2 }
    expect(edgeId(veteran(), [forest, cave])).toBe('cave')
    // 森をクリアすると洞窟は いまここ（遊べる）で霧の外
    expect(edgeId(cleared(veteran()), [forest, cave])).toBe('ruins')
  })
  it('錠の入り口がなければ null', () => {
    expect(fogEdge([])).toBeNull()
  })
})

describe('traveledRoads（たどった道。M14 の D7）', () => {
  const map = worldMap(MAP)
  const layout = map === null ? null : mapLayout(MAP, map.backdrop)
  it('旗の立った入り口から次の入り口まで。クリア前はなし', () => {
    if (map === null || layout === null) throw new Error('地図がない')
    expect(traveledRoads(spots(veteran()), map.backdrop, layout)).toEqual([])
    const roads = traveledRoads(spots(cleared(veteran())), map.backdrop, layout)
    expect(roads).toHaveLength(1)
    // 森 → 道の点 → 洞窟
    expect(roads[0]).toHaveLength(3)
    expect(roads[0]?.[0]?.[0]).toBe(0.2)
    expect(roads[0]?.[2]?.[0]).toBe(0.7)
  })
})

describe('labelSide（名札を伸ばす向き。計画レビューの必須1）', () => {
  it('右の半分の入り口は左へ、左の半分は右へ', () => {
    expect(labelSide([0.8, 0.5])).toBe('left')
    expect(labelSide([0.2, 0.5])).toBe('right')
  })
})

describe('menuBackdropUrl', () => {
  const TITLE: ArtCatalog = {
    monsters: {},
    backdrops: { ...MAP.backdrops, tt: { kind: 'title', aspect: 0.5, focusY: 0.5 } },
  }
  const urls = {
    [backdropFile('t1')]: 'big.webp',
    [backdropFile('t1@500')]: 'small.webp',
    [backdropFile('tt')]: 'title.webp',
  }

  it('地図なら いちばん下のタイルの、いちばん小さい幅の絵', () => {
    expect(menuBackdropUrl(TITLE, 'map', urls)).toBe('small.webp')
  })

  it('タイトルを頼まれたら、タイトルの絵', () => {
    expect(menuBackdropUrl(TITLE, 'title', urls)).toBe('title.webp')
  })

  it('地図がなければ（fixtures）タイトルの絵、それもなければ null', () => {
    const noMap: ArtCatalog = {
      monsters: {},
      backdrops: { tt: { kind: 'title', aspect: 0.5, focusY: 0.5 } },
    }
    expect(menuBackdropUrl(noMap, 'map', urls)).toBe('title.webp')
    expect(menuBackdropUrl({ monsters: {}, backdrops: {} }, 'map', urls)).toBeNull()
  })
})
