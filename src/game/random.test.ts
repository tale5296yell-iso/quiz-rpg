import { describe, expect, it } from 'vitest'
import {
  nextFloat,
  nextInt,
  pickWeighted,
  type RngState,
  sample,
  seedRng,
  shuffle,
} from './random.ts'

/** 状態を進めながら n 個の値を取り出す */
function take<T>(state: RngState, n: number, draw: (s: RngState) => readonly [T, RngState]): T[] {
  const values: T[] = []
  let current = state
  for (let i = 0; i < n; i++) {
    const [value, next] = draw(current)
    values.push(value)
    current = next
  }
  return values
}

describe('nextFloat', () => {
  it('参照実装の mulberry32 と同じ値になる（アルゴリズムを誤って変えたら気づけるように）', () => {
    expect(take(seedRng(1), 3, nextFloat)).toEqual([
      0.6270739405881613, 0.002735721180215478, 0.5274470399599522,
    ])
  })

  it('同じシードからは同じ列になる', () => {
    expect(take(seedRng(42), 20, nextFloat)).toEqual(take(seedRng(42), 20, nextFloat))
  })

  it('違うシードからは違う列になる', () => {
    expect(take(seedRng(1), 5, nextFloat)).not.toEqual(take(seedRng(2), 5, nextFloat))
  })

  it('値は0以上1未満', () => {
    for (const value of take(seedRng(7), 10_000, nextFloat)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('状態は32ビットの符号なし整数のまま進む（JSON にそのまま保存できる）', () => {
    const [, next] = nextFloat(seedRng(0xffffffff))
    expect(Number.isInteger(next)).toBe(true)
    expect(next).toBeGreaterThanOrEqual(0)
    expect(next).toBeLessThanOrEqual(0xffffffff)
    expect(JSON.parse(JSON.stringify({ rngState: next }))).toEqual({ rngState: next })
  })

  it('途中の状態から再開すると、続きの列が同じになる', () => {
    const [, s1] = nextFloat(seedRng(99))
    const [, s2] = nextFloat(s1)
    const restored: RngState = JSON.parse(JSON.stringify(s2))
    expect(take(restored, 10, nextFloat)).toEqual(take(s2, 10, nextFloat))
  })
})

describe('nextInt', () => {
  it('min 以上 max 以下の整数を返し、両端も出る', () => {
    const values = take(seedRng(3), 2_000, (s) => nextInt(s, 1, 6))
    expect(values.every((v) => Number.isInteger(v) && v >= 1 && v <= 6)).toBe(true)
    expect(new Set(values)).toEqual(new Set([1, 2, 3, 4, 5, 6]))
  })

  it('範囲が不正なら例外を投げる', () => {
    expect(() => nextInt(seedRng(1), 5, 1)).toThrow(RangeError)
    expect(() => nextInt(seedRng(1), 0.5, 2)).toThrow(RangeError)
  })
})

describe('pickWeighted', () => {
  it('重みに比例して選ぶ', () => {
    const picks = take(seedRng(11), 20_000, (s) => pickWeighted(s, [1, 3]))
    const rate = picks.filter((i) => i === 1).length / picks.length
    expect(rate).toBeGreaterThan(0.72)
    expect(rate).toBeLessThan(0.78)
  })

  it('重みが0の添字は選ばない', () => {
    const picks = take(seedRng(5), 5_000, (s) => pickWeighted(s, [0, 2, 0, 1, 0]))
    expect(new Set(picks)).toEqual(new Set([1, 3]))
  })

  it('不正な重みでは例外を投げる', () => {
    expect(() => pickWeighted(seedRng(1), [])).toThrow(RangeError)
    expect(() => pickWeighted(seedRng(1), [0, 0])).toThrow(RangeError)
    expect(() => pickWeighted(seedRng(1), [1, -1])).toThrow(RangeError)
    expect(() => pickWeighted(seedRng(1), [1, Number.NaN])).toThrow(RangeError)
  })
})

describe('shuffle', () => {
  it('同じ要素の並べ替えを返し、元の配列は書き換えない', () => {
    const original = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8])
    const [shuffled] = shuffle(seedRng(8), original)
    expect([...shuffled].sort((a, b) => a - b)).toEqual([...original])
    expect(original).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('同じシードなら同じ並びになる', () => {
    const items = ['a', 'b', 'c', 'd', 'e']
    expect(shuffle(seedRng(12), items)[0]).toEqual(shuffle(seedRng(12), items)[0])
  })

  it('空の配列と1要素の配列も扱える', () => {
    expect(shuffle(seedRng(1), [])[0]).toEqual([])
    expect(shuffle(seedRng(1), ['x'])[0]).toEqual(['x'])
  })
})

describe('sample', () => {
  it('重複なしで指定した個数を選ぶ', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l']
    for (const picked of take(seedRng(21), 200, (s) => sample(s, items, 4))) {
      expect(picked).toHaveLength(4)
      expect(new Set(picked).size).toBe(4)
      expect(picked.every((p) => items.includes(p))).toBe(true)
    }
  })

  it('0個と、全部を選ぶ場合も扱える', () => {
    expect(sample(seedRng(1), [1, 2, 3], 0)[0]).toEqual([])
    expect([...sample(seedRng(1), [1, 2, 3], 3)[0]].sort()).toEqual([1, 2, 3])
  })

  it('個数が不正なら例外を投げる', () => {
    expect(() => sample(seedRng(1), [1, 2], 3)).toThrow(RangeError)
    expect(() => sample(seedRng(1), [1, 2], -1)).toThrow(RangeError)
  })
})
