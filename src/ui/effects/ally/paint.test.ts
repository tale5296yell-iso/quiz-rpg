import { afterEach, expect, it, vi } from 'vitest'
import { type ArtName, allyBrush } from './brush.ts'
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

it('並び順と実測した顔の位置、復活先、短縮の有無を描画に渡す', () => {
  const cardX = [110, 302, 410, 532]
  const noop = () => {}
  const fake = { canvas: { width: 780, height: 780 } }
  const g = new Proxy(fake, {
    get: (o, k) => Reflect.get(o, k) ?? (() => ({ addColorStop: noop })),
  }) as unknown as CanvasRenderingContext2D
  vi.stubGlobal('Path2D', class {})
  const cast = (name: ArtName, recipientIndices: number[], spellBoost = false) =>
    allyBrush(g, { name, cardX, partySize: 3, casterIndex: 2, recipientIndices, spellBoost }, 0.7)
  expect(cast('受け流し', []).source).toBe(410)
  expect(
    allyBrush(g, { name: '2倍', partySize: 1, cardX: [220], casterIndex: 0 }, 0.7).targets,
  ).toEqual([220])
  expect(cast('囲炉裏端', [1]).recipientIndices).toEqual([1])
  const glow = vi.fn()
  const gift = vi.fn()
  const show = (name: ArtName, ids: number[], boost = false) => {
    gift.mockClear()
    glow.mockClear()
    const b = cast(name, ids, boost)
    drawings[name]({ ...b, gift, glow })
    return gift.mock.calls.map((c) => c[2])
  }
  expect(show('傘のしずく', [], true)).toEqual([532])
  expect(show('傘のしずく', [1], true)).toEqual([302, 532])
  expect(show('起こす', [2])).toEqual([410])
  expect(show('びっくり箱', [])).toEqual([])
  expect(show('びっくり箱', [], true)).toEqual([532])
  show('囲炉裏端', [1])
  expect(glow.mock.calls.filter((c) => c[1] === 548).map((c) => c[0])).toEqual([302])
})
