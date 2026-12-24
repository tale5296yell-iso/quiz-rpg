// 名前だけ変えた別エリアの枠も検出する。
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { webpSize } from '../scripts/lib/art-image.ts'
import areas from '../src/data/areas.json'
import catalog from '../src/data/art.json'
import { ArtCatalogSchema } from '../src/data/schema.ts'

it('ステージ一覧と開始時の札には、エリアごとに異なる専用の絵を使う', () => {
  const { backdrops } = ArtCatalogSchema.parse(catalog)
  const seen = new Map<string, Buffer>()
  for (const area of areas) {
    const key = `sheet-${area.id}`
    expect(area.art.sheet, area.id).toBe(key)
    expect(backdrops[key]?.kind, key).toBe('sheet')
    const bytes = readFileSync(`src/assets/art/backdrops/${key}.webp`)
    expect(webpSize(bytes), key).not.toBeNull()
    for (const [other, data] of seen) {
      expect(bytes.equals(data), `${key} と ${other} が同じ絵`).toBe(false)
    }
    seen.set(key, bytes)
  }
})
