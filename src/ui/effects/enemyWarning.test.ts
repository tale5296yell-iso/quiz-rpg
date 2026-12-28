import { describe, expect, it } from 'vitest'
import { enemyVisual } from './enemyVisual.ts'
import { warningFrame, warningOrigin } from './enemyWarning.ts'

describe('力をためる予告と全体技の予告', () => {
  it('シシオウは前足と口元、魔王は拳と胸の宝石に集める', () => {
    expect(warningOrigin('shishiou', 'enemyCharge')).toEqual({ x: 0.79, y: 0.6 })
    expect(warningOrigin('shishiou', 'sweepWarning')).toEqual({ x: 0.46, y: 0.41 })
    expect(warningOrigin('maou', 'enemyCharge')).toEqual({ x: 0.86, y: 0.405 })
    expect(warningOrigin('maou', 'sweepWarning')).toEqual({ x: 0.598, y: 0.405 })
    expect(warningOrigin('takumin', 'enemyCharge')).toMatchObject(enemyVisual('takumin'))
  })
  it('絵文字のときは両方の予告を絵文字の中央に集める', () => {
    for (const type of ['enemyCharge', 'sweepWarning'] as const) {
      expect(warningOrigin('shishiou', type, false)).toEqual({ x: 0.5, y: 0.5 })
    }
  })
  it('動きを減らす設定の静止画でも、赤い一点と橙の扇を区別できる', () => {
    expect(warningFrame(0.6, 'enemyCharge')).toMatchObject({ hue: '#ff1820', core: 1, fan: 0 })
    expect(warningFrame(0.6, 'sweepWarning')).toMatchObject({ hue: '#ff8122', core: 1, fan: 1 })
  })
  it('扇は粒が集まった後に広がり、次の演出までに消える', () => {
    expect(warningFrame(0.25, 'sweepWarning')).toMatchObject({ gather: 1, fan: 0 })
    expect(warningFrame(0.85, 'sweepWarning')).toMatchObject({ core: 0, gather: 0 })
    expect(warningFrame(0.85, 'sweepWarning').fan).toBeGreaterThan(0)
    expect(warningFrame(1, 'sweepWarning')).toMatchObject({ core: 0, gather: 0, fan: 0 })
  })
})
