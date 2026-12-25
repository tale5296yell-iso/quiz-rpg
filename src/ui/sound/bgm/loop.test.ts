// ループのつなぎ目（M11 の D1・C3）

import { describe, expect, it } from 'vitest'
import { loudness, normalize, peakOf, rmsOf, wrapTail } from './loop.ts'

describe('wrapTail', () => {
  it('1周の後の余韻を頭に足して、1周の長さにする', () => {
    const samples = Float32Array.from([1, 2, 3, 4, 0.5, 0.25])
    expect(Array.from(wrapTail(samples, 4))).toEqual([1.5, 2.25, 3, 4])
  })

  it('余韻が1周より長くても、くり返し頭に重ねる', () => {
    const samples = Float32Array.from([0, 0, 1, 1, 1])
    expect(Array.from(wrapTail(samples, 2))).toEqual([2, 1])
  })

  it('前奏があれば、余韻は前奏の後（ループの頭）に重ねる', () => {
    const samples = Float32Array.from([9, 1, 2, 3, 0.5])
    expect(Array.from(wrapTail(samples, 4, 1))).toEqual([9, 1.5, 2, 3])
  })

  it('前奏からも2周目からも同じ本編の頭に段差なくつながり、長さは変わらない', () => {
    const source = new Float32Array(1200).fill(0.5)
    const out = wrapTail(source, 1000, 300, 22050)
    expect(out).toHaveLength(1000)
    expect(out[299]).toBe(out[300])
    expect(out[999]).toBe(out[300])
    expect(out[200]).toBe(0.5)
    expect(out[400]).toBe(1)
    expect(out[900]).toBe(0.5)
    expect(source[300]).toBe(0.5)
  })

  it('余韻がなければそのまま（元を書き換えない）', () => {
    const samples = Float32Array.from([1, 2])
    const out = wrapTail(samples, 2)
    expect(Array.from(out)).toEqual([1, 2])
    out[0] = 9
    expect(samples[0]).toBe(1)
  })
})

describe('大きさをそろえる', () => {
  it('振れ幅のいちばん大きいところを target に', () => {
    const out = normalize(Float32Array.from([0.1, -0.4, 0.2]), 0.8)
    expect(peakOf(out)).toBeCloseTo(0.8)
    expect(out[0]).toBeCloseTo(0.2)
  })

  it('loudness：平均の大きさをそろえ、大きすぎる瞬間だけを ceiling の手前に抑える', () => {
    const quiet = Float32Array.from({ length: 1000 }, (_, i) => (i % 2 === 0 ? 0.05 : -0.05))
    expect(rmsOf(loudness(quiet, 0.2, 0.7, 0.95))).toBeCloseTo(0.2)
    const spiky = Float32Array.from({ length: 1000 }, (_, i) => (i === 0 ? 1 : 0.01))
    const out = loudness(spiky, 0.2, 0.7, 0.95)
    expect(peakOf(out)).toBeLessThan(0.95)
    expect(peakOf(out)).toBeGreaterThan(0.7)
  })

  it('無音はそのまま', () => {
    expect(Array.from(normalize(new Float32Array(3), 0.8))).toEqual([0, 0, 0])
  })
})
