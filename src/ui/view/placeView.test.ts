// 1枚絵を画面に置く計算（M10 の D1・D2・D8）。本番の art.json の地図と道で、3つの画面の大きさを確かめる

import { describe, expect, it } from 'vitest'
import areasJson from '../../data/areas.json'
import artJson from '../../data/art.json'
import { AreasFileSchema, ArtCatalogSchema } from '../../data/schema.ts'
import {
  FIELD_INSETS,
  FIELD_MARGIN,
  fieldDepthScale,
  fieldNeedPoints,
  fieldSceneFor,
  placeField,
} from './fieldView.ts'
import { mapLayout, worldMap } from './mapView.ts'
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

describe('本番の地図：タイル4枚・入り口16・道15（M14 の D1・D2）', () => {
  const map = worldMap(catalog)
  it('地図があり、タイルを積める', () => {
    expect(map?.backdrop.tiles).toHaveLength(4)
    expect(map?.backdrop.spots).toHaveLength(16)
    expect(map?.backdrop.road).toHaveLength(15)
    expect(map === null ? null : mapLayout(catalog, map.backdrop)).not.toBeNull()
  })
})

describe('火山の谷・黒岩の曲がり角の会話', () => {
  const area = AreasFileSchema.parse(areasJson).find((a) => a.id === 'volcano')
  const scene = fieldSceneFor(area, 3, 1, catalog)
  it.each([
    [375, 812],
    [390, 844],
    [360, 800],
    [320, 800],
    [320, 960],
  ])('奥へ寄っても4本線とひびが見える（%i×%i）', (width, height) => {
    const b = scene.backdrop
    if (!b) throw new Error('火山の道の絵がない')
    const box = { width, height }
    const p = placeField(box, b, scene.landmarks)
    // 左の4本線と右のひびが、中央にいるゴツトカゲの両脇に見える。
    const x = (u: number) =>
      p.left + (b.vanish[0] + (u - b.vanish[0]) * fieldDepthScale(scene.step)) * p.width
    expect(x(0.134)).toBeGreaterThanOrEqual(FIELD_MARGIN)
    expect(x(0.21)).toBeLessThan(width * 0.3)
    expect(x(0.78)).toBeGreaterThan(width * 0.7)
    expect(x(0.836)).toBeLessThanOrEqual(width - FIELD_MARGIN)
    // 遭遇の最大ズーム中も「！」が右側に収まる。
    expect(x(b.encounter[0]) + 55 * 1.42 * fieldDepthScale(scene.step)).toBeLessThan(width)
  })

  it('別のステージや別の戦闘前は構図を変えない', () => {
    expect(fieldSceneFor(area, 1, 1, catalog).landmarks).toBeNull()
    expect(fieldSceneFor(area, 3, 2, catalog).landmarks).toBeNull()
  })

  it.each(BOXES)('元々印の見える画面はそのまま（%o）', (box) => {
    const b = scene.backdrop
    if (!b) throw new Error('火山の道の絵がない')
    expect(placeField(box, b, scene.landmarks)).toEqual(placeField(box, b))
  })
})

describe('橋の岩柱とエイモンを映す金の帯', () => {
  const areas = AreasFileSchema.parse(areasJson)
  it.each([
    ['volcano', 4, 0.1, 0.22],
    ['volcano', 5, 0.145, 0.38],
    ['seatemple', 3, 0.7, 0.87],
  ] as const)('%s の面番号 %i の手がかりが左右に切れない', (id, index, left, right) => {
    const area = areas.find((a) => a.id === id)
    const scene = fieldSceneFor(area, index, 1, catalog)
    const b = scene.backdrop
    if (!b) throw new Error('道の絵がない')
    for (const box of [...BOXES, { width: 390, height: 844 }, { width: 320, height: 960 }]) {
      const p = placeField(box, b, scene.landmarks)
      const x = (u: number) =>
        p.left + (b.vanish[0] + (u - b.vanish[0]) * fieldDepthScale(scene.step)) * p.width
      expect(x(left)).toBeGreaterThan(0)
      expect(x(right)).toBeLessThanOrEqual(box.width)
      if (id === 'seatemple') {
        // 高さの小さい画面でも、渦模様が「飛ばす」に隠れない。
        const scale = fieldDepthScale(scene.step)
        const cy = p.top + (b.vanish[1] + (0.285 - b.vanish[1]) * scale) * p.height
        expect(cy - 0.05 * scale * p.width).toBeGreaterThan(FIELD_INSETS.top)
        expect(p.covers).toBe(true)
      }
      expect(x(b.encounter[0]) + 55 * 1.42 * fieldDepthScale(scene.step)).toBeLessThan(box.width)
    }
  })
})

describe('魔法の図書館・浮かぶ本の広間の会話', () => {
  const area = AreasFileSchema.parse(areasJson).find((a) => a.id === 'library')
  const scene = fieldSceneFor(area, 6, 1, catalog)
  it.each([
    [375, 812],
    [390, 844],
    [360, 800],
    [320, 800],
    [320, 960],
  ])('階段の3冊と次に飛び出す影絵が収まる（%i×%i）', (width, height) => {
    const b = scene.backdrop
    if (!b) throw new Error('広間の絵がない')
    const p = placeField({ width, height }, b, scene.landmarks)
    const scale = fieldDepthScale(scene.step)
    const x = (u: number) => p.left + (b.vanish[0] + (u - b.vanish[0]) * scale) * p.width
    expect(x(0.84)).toBeGreaterThan(width * 0.7) // 一番下の緑の本の中央はホウキンの右側
    expect(x(0.98)).toBeLessThan(width) // 一番上の青い本まで見える
    expect(x(1)).toBeGreaterThanOrEqual(width)
    expect(x(b.encounter[0]) - 29 * 1.42 * scale).toBeGreaterThan(0)
  })

  it('広間の会話とその直後の歩きだけを調整する', () => {
    expect(fieldSceneFor(area, 6, 0, catalog).landmarks).toBeNull()
    expect(fieldSceneFor(area, 6, 2, catalog).landmarks).toBeNull()
    for (const box of BOXES) {
      const b = scene.backdrop
      if (!b) throw new Error('広間の絵がない')
      expect(placeField(box, b, scene.landmarks)).toEqual(placeField(box, b))
    }
  })
})

describe('本番の道：消失点・出会い・看板が、メッセージの窓より上に入る（C5）', () => {
  const fields = Object.entries(catalog.backdrops).flatMap(([name, b]) =>
    b.kind === 'field' ? [{ name, b }] : [],
  )
  it('空の神殿の鐘と階段を歩き始めから奥まで画面中央に保つ', () => {
    const bell = catalog.backdrops['skytemple-field-8']
    if (bell?.kind !== 'field') throw new Error('鐘の背景がない')
    for (const box of [
      ...BOXES,
      { width: 394, height: 763 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      const p = placeField(box, bell)
      for (const zoom of [1, 1.16, 1.16 * fieldDepthScale(3)]) {
        const center = bell.vanish[0] + (0.5 - bell.vanish[0]) * zoom
        expect(p.left + center * p.width).toBeCloseTo(box.width / 2)
      }
    }
  })

  it('縦長の画面でも道の中心を優先し、出会いの位置によって背景を横に動かさない', () => {
    for (const box of [
      { width: 390, height: 844 },
      { width: 394, height: 763 },
      { width: 360, height: 800 },
      { width: 320, height: 960 },
    ]) {
      for (const { name, b } of fields) {
        const p = placeField(box, b)
        expect(p.covers, name).toBe(true)
        const ideal = box.width / 2 - b.vanish[0] * p.width
        expect(p.left, name).toBeCloseTo(Math.max(box.width - p.width, Math.min(0, ideal)))
        const x =
          p.left + (b.vanish[0] + (b.encounter[0] - b.vanish[0]) * fieldDepthScale(3)) * p.width
        expect(x - 29 * 1.42 * fieldDepthScale(3), name).toBeGreaterThan(0)
        expect(x + 55 * 1.42 * fieldDepthScale(3), name).toBeLessThan(box.width)
      }
    }
  })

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
