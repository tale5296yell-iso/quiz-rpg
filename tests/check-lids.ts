import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect } from 'vitest'
import { webpSize } from '../scripts/lib/art-image.ts'
import lids from '../src/ui/art/lids.ts'

/** 画像を重ねずまぶたで閉じる子は、本体の寸法と閉じ目の範囲を照合する。 */
export function checkLids(image: string) {
  const path = resolve('src/assets/art/monsters', image)
  const layer = lids[image as keyof typeof lids]
  expect(layer, image).toBeDefined()
  expect(existsSync(path + '-blink.webp'), image).toBe(false)
  expect(webpSize(readFileSync(path + '.webp')), image).toEqual({
    width: layer.width,
    height: layer.height,
  })
  expect(layer.eyes.length, image).toBeGreaterThan(0)
  for (const { x, y, rx, ry } of layer.eyes) {
    expect(rx).toBeGreaterThan(0)
    expect(ry).toBeGreaterThan(0)
    expect(x - rx).toBeGreaterThan(0)
    expect(y - ry).toBeGreaterThan(0)
    expect(x + rx).toBeLessThan(layer.width)
    expect(y + ry).toBeLessThan(layer.height)
  }
}
