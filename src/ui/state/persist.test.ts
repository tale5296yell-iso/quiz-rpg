// 何を保存先に書くか（M4 の C11）。

import { describe, expect, it } from 'vitest'
import { veteran } from '../../../tests/fixtures/play.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { planWrites } from './persist.ts'

function player(id: string, exp = 0): SaveV1 {
  return { ...veteran(exp), id }
}

describe('planWrites', () => {
  const a = player('a')
  const b = player('b')

  it('保存先を読み終えるまでは書かない（baseline も作らない）', () => {
    expect(planWrites(null, [a], 'loading', [])).toEqual({ writes: [], baseline: null })
  })

  it('読み込んだ直後（baseline が null）の players は書かず、baseline にする', () => {
    const players = [a, b]
    const plan = planWrites(null, players, 'ready', [])
    expect(plan.writes).toEqual([])
    expect(plan.baseline).toBe(players)
  })

  it('変わったプレイヤーと新しいプレイヤーだけを書く', () => {
    const before = [a, b]
    const a2 = { ...a, updatedAt: 5 }
    const c = player('c')
    const after = [a2, b, c]
    const plan = planWrites(before, after, 'ready', [])
    expect(plan.writes).toEqual([a2, c])
    expect(plan.baseline).toBe(after)
  })

  it('players が同じ配列なら何も書かない（失敗中の ID があっても）', () => {
    const players = [a, b]
    expect(planWrites(players, players, 'writeFailed', ['a'])).toEqual({
      writes: [],
      baseline: players,
    })
  })

  it('2回の変更が1回の effect にまとまっても、最後の値を書く', () => {
    const before = [a, b]
    const a2 = { ...a, updatedAt: 1 }
    const a3 = { ...a2, updatedAt: 2 }
    const b2 = { ...b, updatedAt: 3 }
    // a2 の後に b2・a3 がまとめて届いた
    expect(planWrites(before, [a3, b2], 'ready', []).writes).toEqual([a3, b2])
  })

  it('書けなかった ID は、ほかのプレイヤーが変わったときにも書き直す', () => {
    const before = [a, b]
    const b2 = { ...b, updatedAt: 9 }
    expect(planWrites(before, [a, b2], 'writeFailed', ['a']).writes).toEqual([a, b2])
  })

  it('保存できない（メモリ版）ときも、メモリ版に書く', () => {
    const a2 = { ...a, updatedAt: 1 }
    expect(planWrites([a], [a2], 'unavailable', []).writes).toEqual([a2])
  })
})
