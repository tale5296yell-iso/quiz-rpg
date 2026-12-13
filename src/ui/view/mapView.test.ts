// 冒険の地図の判断（M10 の D1・D5・C2、M14 の D2・D5〜D8）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { enter, veteran } from '../../../tests/fixtures/play.ts'
import { backdropFile } from '../../data/art.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog } from '../../data/schema.ts'
import {
  areaOpenTip,
  areaSheet,
  holdReveal,
  mapLayout,
  mapPointPos,
  mapSpots,
  mapWallet,
  menuBackdropUrl,
  openedByClear,
  pendingAreaOpen,
  revealAfterClear,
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

describe('revealAfterClear・holdReveal（雲が晴れる。M14 の D13）', () => {
  const firstClear = (save: Save): Save => ({
    ...cleared(save),
    records: {
      ...save.records,
      forest: { stages: {}, boss: null, ...save.records.forest, clears: 1 },
    },
  })

  it('はじめてクリアしたときだけ、次の入り口が晴れる', () => {
    const save = firstClear(veteran())
    expect(revealAfterClear(spots(save), 'forest', save)).toBe('cave')
    expect(revealAfterClear(spots(save), null, save)).toBeNull()
  })

  it('クリアの窓を閉じるまで、晴れる予定の入り口は 雲の下のまま（色・名前を見せない。実装レビューの必須）', () => {
    const all = spots(firstClear(veteran()))
    expect(all.find((x) => x.id === 'cave')?.marks.soon).toBe(true)
    const held = holdReveal(all, 'cave').find((x) => x.id === 'cave')
    expect(held?.marks).toMatchObject({ locked: true, hidden: true, soon: false })
    expect(holdReveal(all, null)).toBe(all)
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
      name: null,
      prevName: forest.name,
    })
  })

  it('まだ行けない入り口は、すべて名前を伏せ、窓でも出さない（M14 の実機の指摘）', () => {
    expect(marksOf(veteran(), 'cave')?.hidden).toBe(true)
    expect(marksOf(veteran(), 'ruins')?.hidden).toBe(true)
    expect(marksOf(veteran(), 'forest')?.hidden).toBe(false)
    expect(sheetOf(veteran(), 'ruins')).toMatchObject({ kind: 'locked', name: null })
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

describe('pendingAreaOpen・openedByClear（行けるように なった！。M16 の D4）', () => {
  // 洞窟が遊べるコンテンツ（森を写した2つ目のエリア。地図の入り口の判断だけに使う）
  const { tutorialMonsterId: _t, ...forestRest } = forest
  const cave: Area = { ...forestRest, id: 'cave', order: 2, name: 'どうくつ' }
  const areas = [forest, cave]
  const openSpots = (save: Save) => mapSpots(areas, MAP, save, { ruins: 'いせき' })
  const firstClear = (save: Save): Save => ({
    ...cleared(save),
    records: { ...save.records, forest: { stages: {}, boss: null, clears: 1 } },
  })

  it('前から森をクリアしていて、洞窟をまだ遊んでいなければ、洞窟を1回だけ知らせる', () => {
    const save = cleared(veteran())
    expect(pendingAreaOpen(openSpots(save), save)?.id).toBe('cave')
    const seen: Save = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, areaOpenTip('cave')] },
    }
    expect(pendingAreaOpen(openSpots(seen), seen)).toBeNull()
  })

  it('洞窟を遊んだ人には、チュートリアルのリセットで印が消えても出ない（records を見る）', () => {
    const save: Save = {
      ...cleared(veteran()),
      records: { cave: { stages: {}, boss: null, clears: 0 } },
      tutorial: { firstBattleDone: false, seenTips: [] },
    }
    expect(pendingAreaOpen(openSpots(save), save)).toBeNull()
  })

  it('森をクリアしていなければ出ない', () => {
    expect(pendingAreaOpen(openSpots(veteran()), veteran())).toBeNull()
  })

  it('はじめてのクリアで晴れる遊べる入り口（洞窟）には印を付ける。遊べない入り口（遺跡）には付けない（計画レビューの必須）', () => {
    const save = firstClear(veteran())
    expect(openedByClear(openSpots(save), 'forest', save)).toBe('cave')
    // 洞窟をはじめてクリアすると遺跡の雲は晴れるが、遺跡はまだない（準備中）ので印を付けない
    const caveFirst: Save = {
      ...save,
      progress: { ...save.progress, clearedAreaIds: ['forest', 'cave'] },
      records: { ...save.records, cave: { stages: {}, boss: null, clears: 1 } },
    }
    expect(revealAfterClear(openSpots(caveFirst), 'cave', caveFirst)).toBe('ruins')
    expect(openedByClear(openSpots(caveFirst), 'cave', caveFirst)).toBeNull()
    // 再挑戦のクリアでは晴れないので付けない
    expect(openedByClear(openSpots(save), null, save)).toBeNull()
  })

  describe('遺跡が遊べるようになった（M17 の D4）', () => {
    const ruins: Area = { ...forestRest, id: 'ruins', order: 3, name: 'いせき' }
    const three = [forest, cave, ruins]
    const spots3 = (save: Save) => mapSpots(three, MAP, save, {})
    const bothCleared = (save: Save): Save => ({
      ...save,
      progress: { ...save.progress, clearedAreaIds: ['forest', 'cave'] },
      records: { ...save.records, cave: { stages: {}, boss: null, clears: 1 } },
    })

    it('前から洞窟をクリアしていて、遺跡をまだ遊んでいなければ、遺跡を1回だけ知らせる', () => {
      const save = bothCleared(veteran())
      expect(pendingAreaOpen(spots3(save), save)?.id).toBe('ruins')
      const seen: Save = {
        ...save,
        tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, areaOpenTip('ruins')] },
      }
      expect(pendingAreaOpen(spots3(seen), seen)).toBeNull()
    })

    it('森だけクリアした人には、遺跡ではなく洞窟を知らせる', () => {
      const save = cleared(veteran())
      expect(pendingAreaOpen(spots3(save), save)?.id).toBe('cave')
    })

    it('M17 の後に洞窟をはじめてクリアした人は、雲が晴れるときに遺跡へ印を付ける（2回出さない）', () => {
      const save = bothCleared(cleared(veteran()))
      expect(openedByClear(spots3(save), 'cave', save)).toBe('ruins')
    })
  })
})

describe('いまここ は最後に入ったエリア（M16 の実機の指摘）', () => {
  const { tutorialMonsterId: _t, ...forestRest } = forest
  const cave: Area = { ...forestRest, id: 'cave', order: 2, name: 'どうくつ' }
  const areas = [forest, cave]
  const hereOf = (save: Save) =>
    mapSpots(areas, MAP, save, { ruins: 'いせき' }).find((s) => s.marks.here)?.id
  const both = (lastAreaId: string | null): Save => {
    const save = cleared(veteran())
    return { ...save, progress: { ...save.progress, lastAreaId } }
  }

  it('洞窟まで行けても、最後に森で遊んだら いまここ は森', () => {
    expect(hereOf(both('forest'))).toBe('forest')
    expect(hereOf(both('cave'))).toBe('cave')
  })

  it('まだ記録がなければ、今までどおり まだクリアしていない遊べるエリア', () => {
    expect(hereOf(both(null))).toBe('cave')
  })

  it('ステージを始めると、そのエリアが記録される', () => {
    const entered = enter(veteran(), ctx)
    expect(entered.progress.lastAreaId).toBe('forest')
  })
})

describe('持っている数（M21）', () => {
  const base = veteran()
  const withProgress = (progress: Partial<Save['progress']>): Save => ({
    ...base,
    progress: { ...base.progress, clearedAreaIds: [], reachedStage: {}, shards: 7, ...progress },
  })

  it('どのステージもクリアしていなければ出さない', () => {
    expect(mapWallet(withProgress({}))).toBeNull()
    expect(mapWallet(withProgress({ reachedStage: { forest: 0 } }))).toBeNull()
  })

  it('1つクリアした後は、0 でも出す', () => {
    const save = withProgress({ reachedStage: { forest: 1 }, shards: 0, feathers: 0 })
    expect(mapWallet(save)).toEqual({ shards: 0, feathers: 0 })
    expect(mapWallet(withProgress({ clearedAreaIds: ['forest'], feathers: 3 }))).toEqual({
      shards: 7,
      feathers: 3,
    })
  })
})
