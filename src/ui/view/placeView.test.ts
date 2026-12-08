// 1枚絵を画面に置く計算（M10 の D1・D2・D8）。本番の art.json の地図と道で、3つの画面の大きさを確かめる

import { describe, expect, it } from 'vitest'
import artJson from '../../data/art.json'
import { ArtCatalogSchema } from '../../data/schema.ts'
import { FIELD_INSETS, FIELD_MARGIN, fieldNeedPoints, placeField } from './fieldView.ts'
import { MAP_INSETS, MAP_MARGIN, placeMap, worldMap } from './mapView.ts'
import { isPointSafe, placeArt } from './placeView.ts'

const catalog = ArtCatalogSchema.parse(artJson)

/** e2e と同じ3つの画面（PC は 1列 480px） */
const BOXES = [
  { width: 375, height: 667 },
  { width: 375, height: 550 },
  { width: 480, height: 800 },
] as const

describe('placeArt', () => {
  it('点が真ん中なら、画面いっぱい（cover）に置く', () => {
    const p = placeArt({ width: 375, height: 667 }, 0.5625, [[0.5, 0.5]], { top: 0, bottom: 0 }, 0)
    expect(p.covers).toBe(true)
    expect(p.width).toBeCloseTo(375, 0)
  })

  it('点が広く散っていれば、入るところまで小さくして、余りが出る', () => {
    const box = { width: 375, height: 550 }
    const need = [
      [0.1, 0.05],
      [0.9, 0.95],
    ] as const
    const insets = { top: 60, bottom: 0 }
    const p = placeArt(box, 0.5625, need, insets, 20)
    expect(p.covers).toBe(false)
    for (const point of need) expect(isPointSafe(box, p, point, insets, 20)).toBe(true)
  })

  it('点がなければ真ん中を見せる', () => {
    const p = placeArt({ width: 400, height: 400 }, 2, [], { top: 0, bottom: 0 }, 0)
    expect(p.left).toBeCloseTo(-200, 0)
  })
})

describe('本番の地図：8つの入り口が、3つの画面で上の帯の下に入る（C5）', () => {
  const map = worldMap(catalog)
  it('地図がある', () => {
    expect(map?.backdrop.spots).toHaveLength(8)
  })
  it.each(BOXES)('%o', (box) => {
    if (map === null) throw new Error('地図がありません')
    const p = placeMap(box, map.backdrop)
    for (const s of map.backdrop.spots) {
      expect(isPointSafe(box, p, [s.x, s.y], MAP_INSETS, MAP_MARGIN), s.area).toBe(true)
    }
  })
})

describe('本番の道：消失点・出会い・看板が、メッセージの窓より上に入る（C5）', () => {
  const fields = Object.entries(catalog.backdrops).flatMap(([name, b]) =>
    b.kind === 'field' ? [{ name, b }] : [],
  )
  it('道の絵がある', () => {
    expect(fields.length).toBeGreaterThan(0)
  })
  for (const { name, b } of fields) {
    it.each(BOXES)(`${name} %o`, (box) => {
      const p = placeField(box, b)
      for (const point of fieldNeedPoints(b)) {
        expect(isPointSafe(box, p, point, FIELD_INSETS, FIELD_MARGIN)).toBe(true)
      }
      // 道は全面に見せたい（余りが出ない）
      expect(p.covers).toBe(true)
    })
  }
})
