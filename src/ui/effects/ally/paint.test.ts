import { afterEach, expect, it, vi } from 'vitest'
import type { ArtName } from './brush.ts'
import { drawings, paintAlly } from './paint.ts'

afterEach(() => vi.unstubAllGlobals())

it('全46技を発動から収束まで有限の座標で描き、各フレームの描画状態を元に戻す', () => {
  let depth = 0
  let marks = 0
  function draw(...values: unknown[]) {
    for (const v of values) {
      if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('座標が有限ではありません')
    }
    marks++
    return { addColorStop: () => {} }
  }
  const canvas = { width: 780, height: 788, getContext: () => g }
  const g: CanvasRenderingContext2D = new Proxy(
    {
      canvas,
      save: () => depth++,
      restore: () => {
        if (--depth < 0) throw new Error('restore が多すぎます')
      },
    },
    { get: (target, key) => Reflect.get(target, key) ?? draw },
  ) as unknown as CanvasRenderingContext2D
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('document', { createElement: () => ({ ...canvas }) })
  const names = Object.keys(drawings) as ArtName[]
  expect(names).toHaveLength(46)
  for (const name of names) {
    const reward = ['かけら集め', '経験アップ', '巣立ち', '流れ星'].includes(name)
    marks = 0
    for (const t of [0, 0.15, 0.37, 0.55, 0.75, 0.91, 1]) {
      paintAlly(g, { name, casterIndex: 1, partySize: 3, recipientIndices: [0, 2] }, t, reward)
      expect(depth, name).toBe(0)
    }
    expect(marks, name).toBeGreaterThan(50)
  }
})
