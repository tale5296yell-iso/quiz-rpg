import { describe, expect, it } from 'vitest'
import { at } from './array.ts'

describe('at', () => {
  it('範囲内の要素を返す', () => {
    expect(at(['a', 'b', 'c'], 0)).toBe('a')
    expect(at(['a', 'b', 'c'], 2)).toBe('c')
  })

  it('範囲外や整数でない添字では例外を投げる', () => {
    expect(() => at(['a'], 1)).toThrow(RangeError)
    expect(() => at(['a'], -1)).toThrow(RangeError)
    expect(() => at(['a'], 0.5)).toThrow(RangeError)
    expect(() => at([], 0)).toThrow(RangeError)
  })
})
