// 火山から神殿へ。M31 まで遊べる状態で、その先の入口も検査する。
import { describe, expect, it } from 'vitest'
import areasJson from '../src/data/areas.json'
import artJson from '../src/data/art.json'
import { AreasFileSchema, ArtCatalogSchema } from '../src/data/schema.ts'
import { newSave } from '../src/game/save.ts'
import { MAP_UPCOMING } from '../src/text/screens.ts'
import { cloudSea } from '../src/ui/view/cloudSea.ts'
import {
  areaOpenTip,
  mapLayout,
  mapSpots,
  openedByClear,
  pendingAreaOpen,
  revealAfterClear,
  traveledRoads,
  worldMap,
} from '../src/ui/view/mapView.ts'

const areas = AreasFileSchema.parse(areasJson).filter((a) => a.order <= 12)
const art = ArtCatalogSchema.parse(artJson)
const map = worldMap(art)?.backdrop
const layout = map && mapLayout(art, map)
const mapAfterClear = (order: number) => {
  const save = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'relaxed', display: 'kanji' })
  const ids = areas.filter((a) => a.order <= order).map((a) => a.id)
  const played = {
    ...save,
    progress: { ...save.progress, clearedAreaIds: ids },
    records: Object.fromEntries(ids.map((id) => [id, { stages: {}, boss: null, clears: 1 }])),
  }
  return { save: played, spots: mapSpots(areas, art, played, {}) }
}

describe('火山の谷の開通と地図の道', () => {
  if (!map || !layout) throw new Error('地図がありません')
  it('図書館の初勝利で火山が開き、以前の版で勝った人にも一度だけ知らせる', () => {
    expect(MAP_UPCOMING).not.toHaveProperty('volcano')
    const { save, spots } = mapAfterClear(9)
    expect(openedByClear(spots, 'library', save)).toBe('volcano')
    expect(pendingAreaOpen(spots, save)?.id).toBe('volcano')
    expect(
      pendingAreaOpen(spots, {
        ...save,
        tutorial: { ...save.tutorial, seenTips: [areaOpenTip('volcano')] },
      }),
    ).toBeNull()
  })

  it('神殿は火山で勝つまでは雲と錠。勝ったら雲が晴れて入れる', () => {
    const before = mapAfterClear(9)
    const { spots, save } = mapAfterClear(10)
    const temple = spots.find((s) => s.id === 'seatemple')
    if (!temple?.pos) throw new Error('神殿の入り口がありません')
    const y = temple.pos[1] * layout.height
    expect(before.spots.find((s) => s.id === 'seatemple')?.marks).toMatchObject({
      locked: true,
      hidden: true,
    })
    expect(cloudSea(before.spots, layout)?.edge).toBeGreaterThan(y)
    expect(cloudSea(spots, layout)?.edge).toBeLessThan(y)
    expect(temple).toMatchObject({ playable: true, marks: { locked: false, soon: false } })
    expect(revealAfterClear(spots, 'volcano', save)).toBe('seatemple')
    expect(openedByClear(spots, 'volcano', save)).toBe('seatemple')
    expect(pendingAreaOpen(spots, save)?.id).toBe('seatemple')
    expect(MAP_UPCOMING).not.toHaveProperty('seatemple')
  })

  it('以前の版で神殿をクリアした人にもおもちゃの国の開通を一度だけ知らせる', () => {
    const { spots, save } = mapAfterClear(11)
    expect(spots.find((s) => s.id === 'toyland')).toMatchObject({
      playable: true,
      marks: { locked: false, soon: false },
    })
    expect(revealAfterClear(spots, 'seatemple', save)).toBe('toyland')
    expect(openedByClear(spots, 'seatemple', save)).toBe('toyland')
    expect(MAP_UPCOMING).not.toHaveProperty('toyland')
    expect(pendingAreaOpen(spots, save)?.id).toBe('toyland')
    expect(
      pendingAreaOpen(spots, {
        ...save,
        tutorial: { ...save.tutorial, seenTips: [areaOpenTip('toyland')] },
      }),
    ).toBeNull()
  })

  it('おもちゃの国をクリアすると、空の神殿の名前だけ見える', () => {
    const { spots, save } = mapAfterClear(12)
    expect(spots.find((s) => s.id === 'skytemple')).toMatchObject({
      playable: false,
      marks: { locked: false, soon: true },
    })
    expect(revealAfterClear(spots, 'toyland', save)).toBe('skytemple')
    expect(openedByClear(spots, 'toyland', save)).toBeNull()
  })

  it('図書館から空の神殿まで順に道がつながる', () => {
    for (const [order, from, to] of [
      [9, 'library', 'volcano'],
      [10, 'volcano', 'seatemple'],
      [11, 'seatemple', 'toyland'],
      [12, 'toyland', 'skytemple'],
    ] as const) {
      const { spots } = mapAfterClear(order)
      const roads = traveledRoads(spots, map, layout)
      expect(roads).toHaveLength(order)
      expect(roads.at(-1)?.[0]).toEqual(spots.find((s) => s.id === from)?.pos)
      expect(roads.at(-1)?.at(-1)).toEqual(spots.find((s) => s.id === to)?.pos)
    }
  })
})
