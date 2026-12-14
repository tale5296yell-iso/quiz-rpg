// 雲の海（まだ地図を持っていない土地をおおう。いその決定 2026-12-14）

import { describe, expect, it } from 'vitest'
import { cloudSea, isFar, partingPuffs } from './cloudSea.ts'
import type { MapLayout, SpotView } from './mapView.ts'

const layout: MapLayout = { tiles: [], height: 6 }
/** 下から6つの入り口。はじめの open 個がひらけている */
const spots = (open: number): SpotView[] =>
  [0.93, 0.8, 0.6, 0.4, 0.2, 0.06].map((y, i) => ({
    id: `a${i}`,
    pos: [i % 2 === 0 ? 0.3 : 0.7, y],
    name: '',
    area: undefined,
    playable: i < open,
    prevName: null,
    marks: {
      here: i === 0,
      flag: false,
      soon: false,
      locked: i >= open,
      hidden: i >= open,
    },
  }))

describe('雲の海', () => {
  it('まだ行けない最初の土地から上を、すき間なくおおう。ひらけた土地には掛からない', () => {
    const sea = cloudSea(spots(2), layout)
    if (sea === null) throw new Error('雲の海がない')
    expect(sea.edge).toBeCloseTo(((0.8 + 0.6) / 2) * 6)
    for (const p of sea.puffs) expect(p.y).toBeLessThan(sea.edge)
    // どの高さにも雲がある（てっぺんの城のまわりを除く）
    for (let y = 1; y < sea.edge - 0.3; y += 0.1)
      expect(
        sea.puffs.some((p) => Math.abs(p.y - y) < 0.15),
        `${y}`,
      ).toBe(true)
  })

  it('全部ひらけたら、雲の海はない', () => {
    expect(cloudSea(spots(6), layout)).toBeNull()
  })

  it('ひらくと、その土地の分の雲だけが割れ、残る雲は動かない', () => {
    const before = cloudSea(spots(2), layout)
    const now = cloudSea(spots(3), layout)
    const gone = partingPuffs(before, now)
    expect(gone.length).toBeGreaterThan(0)
    expect(gone.length + (now?.puffs.length ?? 0)).toBe(before?.puffs.length)
    for (const p of now?.puffs ?? []) expect(before?.puffs).toContainEqual(p)
    for (const p of gone) expect(p.y).toBeGreaterThan((now?.edge ?? 0) - 0.3)
  })

  it('てっぺんの城のまわりには雲を置かない', () => {
    const sea = cloudSea(spots(1), layout)
    const peak = sea?.peak
    if (peak == null) throw new Error('城がない')
    for (const p of sea?.puffs ?? [])
      expect(Math.hypot(p.x - peak[0], p.y - peak[1])).toBeGreaterThan(0.14)
  })

  it('「？？？」の札は、次の1つだけに出す', () => {
    expect(spots(2).map((s) => isFar(spots(2), s.id))).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ])
  })
})
