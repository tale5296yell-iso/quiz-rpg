import { describe, expect, it } from 'vitest'
import { ceilByRate, floorByRate } from './rate.ts'

describe('割合の丸め（M2 の D22）', () => {
  it('浮動小数点の誤差で1ずれない', () => {
    // 0.3 * 10 = 3.0000000000000004 を、そのまま切り上げると4になる
    expect(ceilByRate(10, 0.3)).toBe(3)
    // 0.29 * 100 = 28.999999999999996 を、そのまま切り捨てると28になる
    expect(floorByRate(100, 0.29)).toBe(29)
    expect(floorByRate(30 * 8, 1, 16)).toBe(15)
  })

  it('割り切れないときは、切り捨て・切り上げる', () => {
    expect(floorByRate(30 * 7, 1, 16)).toBe(13)
    expect(ceilByRate(11, 0.5)).toBe(6)
    expect(ceilByRate(16, 0.5)).toBe(8)
  })

  it('分母が正でなければ例外', () => {
    expect(() => floorByRate(1, 1, 0)).toThrow(RangeError)
  })
})
