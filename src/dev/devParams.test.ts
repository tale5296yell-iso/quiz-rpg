// 開発用のパラメータと操作（M3 の 2.10・C4）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, enter, fresh, runOf } from '../../tests/fixtures/play.ts'
import { addExp, setEnemyHp, setPlayerHp, skipToBoss } from './debugOps.ts'
import { NO_DEV_PARAMS, parseDevParams } from './devParams.ts'

describe('parseDevParams', () => {
  it('開発ビルドで ?seed・?debug・?art・?content を読む', () => {
    expect(parseDevParams('?seed=42&debug&content=fixtures', true)).toEqual({
      seed: 42,
      debug: true,
      art: false,
      content: 'fixtures-full',
      autoNextMs: null,
    })
    expect(parseDevParams('?art', true).art).toBe(true)
    expect(parseDevParams('?autonext=1500', true).autoNextMs).toBe(1500)
    expect(parseDevParams('?autonext=x', true).autoNextMs).toBeNull()
    expect(parseDevParams('?content=fixtures-sparse', true).content).toBe('fixtures-sparse')
  })

  it('不正な値は無視する', () => {
    expect(parseDevParams('?seed=-1&content=x', true)).toEqual(NO_DEV_PARAMS)
    expect(parseDevParams('?seed=abc', true).seed).toBeNull()
  })

  it('本番ビルドでは、いつも何もしない', () => {
    expect(parseDevParams('?seed=42&debug&content=fixtures', false)).toEqual(NO_DEV_PARAMS)
  })
})

describe('debugOps', () => {
  const ctx = fixtureContext('full')
  const save = enter(fresh(), ctx, 1)

  it('HP・敵の HP・経験値を書き換える', () => {
    expect(runOf(setPlayerHp(save, 1)).hp).toBe(1)
    expect(runOf(setEnemyHp(save, 1)).battle?.enemyHp).toBe(1)
    expect(addExp(save, 10).progress.exp).toBe(10)
  })

  it('ボスの前（最後のステージで、ザコを全部倒したフィールド）へ。advance でボス戦になる', () => {
    const area = ctx.index.areaById.get('forest')
    if (area === undefined) throw new Error('森がありません')
    const skipped = skipToBoss(save, area)
    expect(runOf(skipped)).toMatchObject({ stageIndex: 2, defeatedCount: 1, battle: null })
    const boss = act(skipped, { type: 'advance' }, ctx)
    expect(runOf(boss).battle?.isBoss).toBe(true)
  })

  it('変えるものがなければ同じ参照を返す', () => {
    expect(addExp(save, 0)).toBe(save)
    expect(setPlayerHp(fresh(), 1).run).toBeNull()
  })
})
