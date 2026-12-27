// 地図を動かす判断（M14 の D4・D5。計画レビューの必須1）

import { describe, expect, it } from 'vitest'
import {
  centerFraction,
  clampPan,
  FOCUS_ANCHOR_Y,
  focusOffset,
  fromCenter,
  GLIDE_MS,
  glideAt,
  inertiaStep,
  isOutside,
  isPointVisible,
  isTap,
  panBounds,
  releaseVelocity,
  TAP_SLOP,
  wheelDelta,
} from './panView.ts'

const INSETS = { top: 72, bottom: 0 }
const PHONE = { width: 375, height: 667 }

it('地図を離れている間に縦向きにしても同じ地点が窓の中心に戻る', () => {
  const center = centerFraction(
    { x: 0, y: -1560 },
    { width: 480, height: 720 },
    { width: 480, height: 2880 },
  )
  expect(fromCenter(center, { width: 1024, height: 1320 }, { width: 1024, height: 6144 })).toEqual({
    x: 0,
    y: -3436,
  })
})

describe('panBounds（範囲）', () => {
  it('地図が窓より広い：左右と上下に動かせる。地図はいつも窓を覆う（上の端も窓の上まで）', () => {
    const b = panBounds(PHONE, { width: 450, height: 3000 }, INSETS)
    expect(b).toEqual({ minX: -75, maxX: 0, minY: 667 - 3000, maxY: 0 })
  })
  it('地図が窓より狭い向きは真ん中に固定', () => {
    const b = panBounds({ width: 800, height: 600 }, { width: 760, height: 300 }, INSETS)
    expect(b.minX).toBe(20)
    expect(b.maxX).toBe(20)
    expect(b.minY).toBe(b.maxY)
    expect(b.minY).toBe((600 - 300) / 2)
  })
})

describe('focusOffset（開いたとき・いまここへ）', () => {
  const map = { width: 450, height: 3000 }
  const bounds = panBounds(PHONE, map, INSETS)
  it('横はいつも地図の真ん中、縦は いまここ を窓の 55% に', () => {
    const o = focusOffset(2000, PHONE, map, INSETS, bounds)
    expect(o.x).toBe(-37.5)
    expect(o.y).toBeCloseTo(72 + (667 - 72) * FOCUS_ANCHOR_Y - 2000)
  })
  it('範囲の端なら端で止める', () => {
    expect(focusOffset(2990, PHONE, map, INSETS, bounds).y).toBe(bounds.minY)
    expect(focusOffset(10, PHONE, map, INSETS, bounds).y).toBe(bounds.maxY)
  })
  it('横が真ん中なら、地図の幅の 0.16〜0.84 の入り口が窓の中に入る（右の列が切れない）', () => {
    const o = focusOffset(1500, PHONE, map, INSETS, bounds)
    for (const x of [0.16, 0.84]) {
      expect(isPointVisible({ x: x * map.width, y: 1500 }, o, PHONE, INSETS, 24)).toBe(true)
    }
  })
})

describe('範囲・慣性', () => {
  const bounds = { minX: -100, maxX: 0, minY: -1000, maxY: 72 }
  it('isOutside・clampPan', () => {
    expect(isOutside({ x: 10, y: 0 }, bounds)).toBe(true)
    expect(isOutside({ x: -10, y: 0 }, bounds)).toBe(false)
    expect(clampPan({ x: 10, y: -2000 }, bounds)).toEqual({ x: 0, y: -1000 })
  })
  it('慣性はだんだん遅くなって止まる', () => {
    let offset = { x: -50, y: 0 }
    let velocity = { x: 0, y: -1 }
    let steps = 0
    let done = false
    while (!done && steps < 1000) {
      const s = inertiaStep(offset, velocity, 16, bounds)
      expect(Math.abs(s.velocity.y)).toBeLessThanOrEqual(Math.abs(velocity.y))
      offset = s.offset
      velocity = s.velocity
      done = s.done
      steps++
    }
    expect(done).toBe(true)
    expect(offset.y).toBeLessThan(0)
  })
  it('端に着いたら、その向きの速さを 0 にして止まる', () => {
    const s = inertiaStep({ x: -50, y: -990 }, { x: 0, y: -2 }, 16, bounds)
    expect(s.offset.y).toBe(-1000)
    expect(s.velocity.y).toBe(0)
  })
})

describe('タップの見分け・離したときの速さ', () => {
  it(`${TAP_SLOP}px 未満はタップ、以上はドラッグ`, () => {
    expect(isTap({ x: 0, y: 0 }, { x: TAP_SLOP - 1, y: 0 })).toBe(true)
    expect(isTap({ x: 0, y: 0 }, { x: TAP_SLOP, y: 0 })).toBe(false)
  })
  it('最後の動きから速さ。指を止めてから離したら 0', () => {
    const samples = [
      { t: 0, x: 0, y: 0 },
      { t: 40, x: 0, y: 40 },
      { t: 60, x: 0, y: 60 },
    ]
    expect(releaseVelocity(samples, 60).y).toBeCloseTo(1)
    expect(releaseVelocity(samples, 300)).toEqual({ x: 0, y: 0 })
    expect(releaseVelocity([], 0)).toEqual({ x: 0, y: 0 })
  })
  it('速さには上限がある', () => {
    const v = releaseVelocity(
      [
        { t: 0, x: 0, y: 0 },
        { t: 10, x: 0, y: 500 },
      ],
      10,
    )
    expect(v.y).toBe(3)
  })
})

describe('glideAt・wheelDelta・isPointVisible', () => {
  it('寄せる動きは GLIDE_MS で着く', () => {
    const from = { x: 0, y: 0 }
    const to = { x: 0, y: -100 }
    expect(glideAt(from, to, 0).offset.y).toBe(0)
    expect(glideAt(from, to, GLIDE_MS / 2).offset.y).toBeLessThan(-50)
    expect(glideAt(from, to, GLIDE_MS)).toEqual({ offset: to, done: true })
  })
  it('ホイール：縦は上下、Shift は左右、行の単位は px に', () => {
    expect(wheelDelta({ deltaX: 0, deltaY: 100, deltaMode: 0, shiftKey: false }, 600)).toEqual({
      x: -0,
      y: -100,
    })
    expect(wheelDelta({ deltaX: 0, deltaY: 100, deltaMode: 0, shiftKey: true }, 600)).toEqual({
      x: -100,
      y: 0,
    })
    expect(wheelDelta({ deltaX: 0, deltaY: 3, deltaMode: 1, shiftKey: false }, 600).y).toBe(-120)
  })
  it('見える窓の中か（上の帯の下）', () => {
    const o = { x: 0, y: 0 }
    expect(isPointVisible({ x: 100, y: 60 }, o, PHONE, INSETS, 0)).toBe(false)
    expect(isPointVisible({ x: 100, y: 300 }, o, PHONE, INSETS, 0)).toBe(true)
  })
})
