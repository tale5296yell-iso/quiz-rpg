// 火山の谷で使う絵の取り違えと、目閉じの寸法違いを検出する。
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
const sprites = monsters.filter((m) => m.id.endsWith('-volcano') && !m.id.startsWith('training'))

it('火山の13体はそれぞれ専用の絵を持ち、通常と目閉じの寸法が合う', () => {
  expect(sprites).toHaveLength(13)
  expect(new Set(sprites.map((m) => m.art.image)).size).toBe(13)
  for (const { baseId, art: sprite } of sprites) {
    expect(sprite.image).toBe(baseId)
    if (!art.monsters[baseId]?.eyes) {
      checkLids(baseId)
      continue
    }
    const path = 'assets/art/monsters/' + baseId
    const normal = read(`${path}.webp`)
    const blink = read(`${path}-blink.webp`)
    expect(webpSize(normal), baseId).not.toBeNull()
    expect(webpSize(blink), baseId).toEqual(webpSize(normal))
    expect(blink.equals(normal), baseId).toBe(false)
  }
})

it('窓・ぬしの闘技場・道9枚・勝負の印の絵がある', () => {
  expect(areas.find((a) => a.id === 'volcano')?.art).toMatchObject({
    sheet: 'sheet-volcano',
    boss: 'volcano-lair',
  })
  for (const name of [
    'sheet-volcano',
    'volcano-lair',
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `volcano-field-${n}`),
  ]) {
    expect(art.backdrops[name], name).toBeDefined()
    expect(webpSize(read(`assets/art/backdrops/${name}.webp`)), name).not.toBeNull()
  }
  expect(webpSize(read('story/assets/story-volcano-marks.webp'))).not.toBeNull()
})
