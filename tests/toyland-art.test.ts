// おもちゃの国で使う絵の取り違えと、目閉じの寸法違い・目の位置の抜けを検出する。
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { webpSize } from '../scripts/lib/art-image.ts'
import areas from '../src/data/areas.json'
import catalog from '../src/data/art.json'
import monsters from '../src/data/monsters.json'
import { ArtCatalogSchema } from '../src/data/schema.ts'

import { checkLids } from './check-lids.ts'

const art = ArtCatalogSchema.parse(catalog)
const read = (file: string) => readFileSync(resolve('src', file))

// 追加面の2体を含むザコ13種・ぬし・レア
const BASE_IDS = [
  'pandama',
  'komarisu',
  'kurumimi',
  'ahiruppu',
  'pazushima',
  'tsumikoara',
  'achibashi',
  'banegaeru',
  'kishabu',
  'burikinaito',
  'tsugihagi',
  'kendawani',
  'tekagezaru',
  'nikoperi',
  'merigo',
]
const sprites = monsters.filter((m) => m.id.endsWith('-toyland') && !m.id.startsWith('training'))

it('おもちゃの国の15体は名簿どおりで、それぞれ専用の絵を持つ', () => {
  expect(sprites.map((m) => m.baseId).sort()).toEqual([...BASE_IDS].sort())
  expect(new Set(sprites.map((m) => m.art.image)).size).toBe(15)
})

it('通常と目閉じの寸法が合い、絵が違い、目の位置がある', () => {
  expect(sprites).toHaveLength(15)
  for (const { baseId, art: sprite } of sprites) {
    expect(sprite.image).toBe(baseId)
    const eyes = art.monsters[baseId]?.eyes
    if (!eyes) {
      checkLids(baseId)
      continue
    }
    expect(eyes.x, baseId).toBeGreaterThan(0)
    expect(eyes.x, baseId).toBeLessThan(1)
    expect(eyes.y, baseId).toBeGreaterThan(0)
    expect(eyes.y, baseId).toBeLessThan(1)
    expect(eyes.rx, baseId).toBeGreaterThan(0)
    expect(eyes.ry, baseId).toBeGreaterThan(0)
    const path = 'assets/art/monsters/' + baseId
    const normal = read(`${path}.webp`)
    const blink = read(`${path}-blink.webp`)
    expect(webpSize(normal), baseId).not.toBeNull()
    expect(webpSize(blink), baseId).toEqual(webpSize(normal))
    expect(blink.equals(normal), baseId).toBe(false)
  }
})

it('地図の紋章・窓・ぬしの闘技場・道9枚の絵がある', () => {
  expect(areas.find((a) => a.id === 'toyland')?.art).toMatchObject({
    sheet: 'sheet-toyland',
    boss: 'toyland-lair',
  })
  for (const name of [
    'emblem-toyland',
    'sheet-toyland',
    'toyland-lair',
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `toyland-field-${n}`),
  ]) {
    expect(art.backdrops[name], name).toBeDefined()
    expect(webpSize(read(`assets/art/backdrops/${name}.webp`)), name).not.toBeNull()
  }
})
