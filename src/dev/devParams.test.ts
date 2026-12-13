// 開発用のパラメータと操作（M3 の 2.10・C4）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, enter, FIRST_COMPANION, fresh, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import {
  addCompanion,
  addExp,
  fillSkills,
  setEnemyHp,
  setMembersHp,
  skipToBoss,
} from './debugOps.ts'
import { NO_DEV_PARAMS, parseDevParams } from './devParams.ts'

describe('parseDevParams', () => {
  it('開発ビルドで ?seed・?debug・?art・?content を読む', () => {
    expect(parseDevParams('?seed=42&debug&content=fixtures', true)).toEqual({
      seed: 42,
      debug: true,
      art: false,
      story: false,
      content: 'fixtures-full',
      autoNextMs: null,
    })
    expect(parseDevParams('?art', true).art).toBe(true)
    expect(parseDevParams('?story', true).story).toBe(true)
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
  const save = enter(veteran(), ctx, 1)

  it('仲間の HP・敵の HP・仲間の経験値を書き換える', () => {
    expect(runOf(setMembersHp(save, 1)).members.map((m) => m.hp)).toEqual([1])
    expect(runOf(setEnemyHp(save, 1)).battle?.enemyHp).toBe(1)
    expect(addExp(save, 10).progress.companions).toEqual([
      { id: FIRST_COMPANION, exp: 10, visits: 1 },
    ])
  })

  it('気絶している子の HP は そのまま', () => {
    const run = runOf(save)
    const fainted = { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 0 })) } }
    expect(setMembersHp(fainted, 5)).toBe(fainted)
  })

  it('スキルの待ちを 0 にする', () => {
    const run = runOf(save)
    const waiting = {
      ...save,
      run: {
        ...run,
        members: run.members.map((m) => ({ ...m, cooldown: 3 })),
        spellCooldowns: { iyashi: 2 },
      },
    }
    const filled = runOf(fillSkills(waiting))
    expect(filled.members.map((m) => m.cooldown)).toEqual([0])
    expect(filled.spellCooldowns).toEqual({})
  })

  it('まだ仲間でない子を1匹足し、空きがあれば顔ぶれに入れる', () => {
    const added = addCompanion(save, [FIRST_COMPANION, 'other'])
    expect(added.progress.companions.map((c) => c.id)).toEqual([FIRST_COMPANION, 'other'])
    expect(added.progress.party).toEqual([FIRST_COMPANION, 'other'])
    expect(addCompanion(save, [FIRST_COMPANION])).toBe(save)
  })

  it('ボスの前（最後のステージで、ザコを全部倒したフィールド）へ。advance でボス戦になる', () => {
    const area = ctx.index.areaById.get('forest')
    if (area === undefined) throw new Error('森がありません')
    const skipped = skipToBoss(save, area)
    expect(runOf(skipped)).toMatchObject({ stageIndex: 2, defeatedCount: 1, battle: null })
    const boss = act(skipped, { type: 'advance' }, ctx)
    expect(runOf(boss).battle?.isBoss).toBe(true)
  })

  it('ステージの外からは、ボスのステージの鍵を外すだけ（前のステージを クリアしたことにする）', () => {
    const area = ctx.index.areaById.get('forest')
    if (area === undefined) throw new Error('森がありません')
    const outside: Save = { ...save, run: null }
    const unlocked = skipToBoss(outside, area)
    expect(unlocked.run).toBeNull()
    expect(Object.keys(unlocked.records.forest?.stages ?? {})).toEqual(['0', '1'])
    expect(unlocked.progress.reachedStage.forest).toBe(2)
  })

  it('変えるものがなければ同じ参照を返す', () => {
    expect(addExp(save, 0)).toBe(save)
    expect(addExp(fresh(), 10).progress.companions).toEqual([])
    expect(setMembersHp(fresh(), 1).run).toBeNull()
  })
})
