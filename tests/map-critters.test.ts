import { expect, it } from 'vitest'
import areasJson from '../src/data/areas.json'
import artJson from '../src/data/art.json'
import { AreasFileSchema, ArtCatalogSchema } from '../src/data/schema.ts'
import { newSave } from '../src/game/save.ts'
import { areaZakoIds } from '../src/game/stages.ts'
import { CRITTERS_PER_SPOT, mapSpots, spotCritters, worldMap } from '../src/ui/view/mapView.ts'

it('全エリアの入口に、そこで出会ったモンスターだけが1体跳ねる', () => {
  const areas = AreasFileSchema.parse(areasJson)
  const art = ArtCatalogSchema.parse(artJson)
  const map = worldMap(art)?.backdrop
  const save = newSave({ id: 'p', now: 0, name: 'テスト', difficulty: 'normal', display: 'kanji' })
  const spots = mapSpots(areas, art, save, {})
  for (const area of areas) {
    const index = spots.findIndex((s) => s.id === area.id)
    const spot = spots[index]
    const point = map?.spots[index]
    const [first, second] = areaZakoIds(area)
    if (!spot || !point || !first || !second) throw new Error(area.id)
    const points = point.critters ?? []
    expect(points[0]?.tile, area.id).toBe(point.tile)
    const max = Math.min(points.length, CRITTERS_PER_SPOT)
    expect(spotCritters(spot, save, max)).toEqual([])
    const met = { status: 'met', defeated: 0, favoriteKnown: false } as const
    const seen = { ...save, bestiary: { [first]: met, [second]: met } }
    expect(spotCritters(spot, seen, max)).toEqual([first])
  }
})
