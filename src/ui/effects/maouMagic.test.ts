import { describe, expect, it } from 'vitest'
import { maouMagicFrame } from './maouMagic.ts'

const chest = { x: 205, y: 125 }
const left = { x: 55, y: 298 }
const middle = { x: 180, y: 298 }
const right = { x: 305, y: 298 }
const party = [left, middle, right]

describe('魔王の三つの技', () => {
  it.each(['enemyAttack', 'enemyStrong', 'sweep'] as const)(
    '%s は再生の半分で札に着弾する',
    (move) => {
      const frame = (p: number) => maouMagicFrame(move, p, chest, party, 360, 300)
      expect(frame(0.49)?.shots.every(({ head }) => head.y < left.y)).toBe(true)
      expect(frame(0.5)?.shots.map(({ head }) => head)).toEqual(move === 'sweep' ? party : [left])
      expect(frame(0.5)?.age).toBe(0)
      expect(frame(0.75)?.age).toBe(0.5)
      expect(frame(0)).toBeNull()
      expect(frame(1)).toBeNull()
    },
  )

  it('星の矢は弧を描き、拳は発射点からまっすぐ進む', () => {
    const arrow = maouMagicFrame('enemyAttack', 0.29, chest, party, 360, 300)?.shots[0]
    const fist = maouMagicFrame('enemyStrong', 0.33, chest, party, 360, 300)?.shots[0]
    expect(arrow?.tail).toEqual(chest)
    expect(arrow?.head.x).toBeLessThan((chest.x + left.x) / 2)
    expect(fist?.head.x).toBeCloseTo(chest.x + (left.x - chest.x) / 4)
    expect(fist?.head.y).toBeCloseTo(chest.y + (left.y - chest.y) / 4)
  })

  it('全体技は残る一人にも天球から降り、同じ時刻の形は再生順に左右されない', () => {
    const frame = (p: number) => maouMagicFrame('sweep', p, chest, [right], 360, 300)
    const first = frame(0.25)
    expect(first?.shots[0]?.head.y).toBeLessThan(chest.y)
    expect(frame(0.5)?.shots.map(({ head }) => head)).toEqual([right])
    expect(frame(0.25)).toEqual(first)
  })

  it('対象や描画領域がなければ何も描かない', () => {
    expect(maouMagicFrame('sweep', 0.4, chest, [], 360, 300)).toBeNull()
    expect(maouMagicFrame('sweep', 0.4, chest, party, 360, 0)).toBeNull()
    expect(maouMagicFrame('sweep', 0.4, chest, party, 0, 300)).toBeNull()
  })
})
