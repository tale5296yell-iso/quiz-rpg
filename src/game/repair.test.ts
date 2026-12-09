import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import { deepFreeze } from '../../tests/fixtures/deepFreeze.ts'
import { choose, enter, runOf, toBossGate, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Area, Content } from '../data/schema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { repairSave } from './repair.ts'

const ctx = fixtureContext('full')
const content = fixtureContent('full')

/** 森の中で、1体目のザコと戦っている途中（出題中）のプレイヤー */
function inBattle(): Save {
  const started = enter(veteran(30), ctx, 7)
  return choose(started, ctx)
}

function forest(c: Content = content): Area {
  const area = c.areas.find((a) => a.id === 'forest')
  if (area === undefined) throw new Error('森がありません')
  return area
}

/** コンテンツを差し替えた ctx */
function withContent(change: (c: Content) => Content): GameContext {
  return createGameContext(change(structuredClone(content)), BALANCE)
}

function withForest(change: (a: Area) => Area): GameContext {
  return withContent((c) => ({
    ...c,
    areas: c.areas.map((a) => (a.id === 'forest' ? change(a) : a)),
  }))
}

function withoutMonster(id: string): GameContext {
  return withContent((c) => ({ ...c, monsters: c.monsters.filter((m) => m.id !== id) }))
}

/** run を捨てたとき、ほかの項目が残っていること */
function expectDropped(before: Save, c: GameContext) {
  const result = repairSave(before, c)
  expect(result.repairs).toEqual(['runDropped'])
  expect(result.save.run).toBeNull()
  const { run: _run, ...rest } = result.save
  const { run: _before, ...expected } = before
  expect(rest).toEqual(expected)
}

describe('repairSave：参照切れの run を捨てる（R1〜R6）', () => {
  it('R1：エリアがない', () => {
    expectDropped(
      inBattle(),
      withContent((c) => ({ ...c, areas: [] })),
    )
  })

  it('R1：ステージがない（ステージが減った）', () => {
    const save = inBattle()
    expectDropped({ ...save, run: { ...runOf(save), stageIndex: 5 } }, ctx)
  })

  it('R2：zakoIds の長さがステージの zakoCount と違う', () => {
    expectDropped(
      inBattle(),
      withForest((a) => ({
        ...a,
        stages: a.stages.map((s, i) => (i === 0 ? { ...s, zakoCount: s.zakoCount + 1 } : s)),
      })),
    )
  })

  it('R3：zakoIds の中に存在しないモンスターがある', () => {
    const save = inBattle()
    // 戦闘中ではない（2体目以降の）ザコを消す
    const second = runOf(save).zakoIds[1]
    if (second === undefined) throw new Error('2体目がいません')
    expectDropped(save, withoutMonster(second))
  })

  it('R4：ボスのモンスターがない', () => {
    expectDropped(inBattle(), withoutMonster(forest().bossId))
  })

  it('R5：defeatedCount がステージの zakoCount より大きい', () => {
    const save = inBattle()
    const run = runOf(save)
    expectDropped({ ...save, run: { ...run, defeatedCount: run.zakoIds.length + 1 } }, ctx)
  })

  it('R6：戦闘中のモンスターがない', () => {
    // zakoIds とボスはそろっていて、戦闘中のモンスターだけがない（R3・R4 では見つからない場合）
    const save = inBattle()
    const run = runOf(save)
    const battle = run.battle
    if (battle === null) throw new Error('戦闘中ではありません')
    expectDropped(
      { ...save, run: { ...run, battle: { ...battle, monsterId: 'gone-forest' } } },
      ctx,
    )
  })

  it('ボス戦の直前（戦闘の間）でも、ボスがいなければ捨てる', () => {
    const gate = toBossGate(veteran(30), ctx)
    expect(runOf(gate).battle).toBeNull()
    expectDropped(gate, withoutMonster(forest().bossId))
  })
})

describe('repairSave：ステージが減ったとき（M13 の D2）', () => {
  it('たどり着いたステージと、ステージの記録を範囲の中に切り詰める（run がなくても）', () => {
    const base = veteran()
    const record = {
      clears: 1,
      bestCombo: 2,
      fewestQuestions: 5,
      noDamageClear: false,
      missions: [],
    }
    const save: Save = {
      ...base,
      progress: { ...base.progress, reachedStage: { forest: 7, sea: 3 } },
      records: {
        forest: { clears: 0, stages: { '0': record, '1': record, '6': record }, boss: null },
      },
    }
    const result = repairSave(save, ctx)
    expect(result.repairs).toEqual(['stagesClamped'])
    // fixtures の森は3ステージ（最後は 2）。ほかのエリア（コンテンツにない）はそのまま
    expect(result.save.progress.reachedStage).toEqual({ forest: 2, sea: 3 })
    expect(Object.keys(result.save.records.forest?.stages ?? {})).toEqual(['0', '1'])
  })

  it('範囲の中なら、同じ参照を返す', () => {
    const base = veteran()
    const save: Save = { ...base, progress: { ...base.progress, reachedStage: { forest: 1 } } }
    expect(repairSave(save, ctx).save).toBe(save)
  })
})

describe('repairSave：切り詰め', () => {
  it('最大値が下がったら、HP・MP を最大値に切り詰める', () => {
    const save = inBattle()
    const run = runOf(save)
    const lower = {
      ...BALANCE,
      player: { baseHp: run.hp - 3, hpPerLevel: 0, baseMp: run.mp - 2, mpPerLevel: 0 },
    }
    const c = createGameContext(content, lower)
    const result = repairSave(save, c)
    expect(result.repairs).toEqual(['hpClamped', 'mpClamped'])
    const fixed = runOf(result.save)
    expect(fixed.hp).toBeLessThan(run.hp)
    expect(fixed.mp).toBeLessThan(run.mp)
    expect(fixed.battle).toEqual(run.battle)
  })

  it('モンスターの HP が下がったら、敵の HP をその値に切り詰める', () => {
    const save = inBattle()
    const battle = runOf(save).battle
    if (battle === null) throw new Error('戦闘中ではありません')
    const c = withContent((x) => ({
      ...x,
      monsters: x.monsters.map((m) => (m.id === battle.monsterId ? { ...m, hp: 1 } : m)),
    }))
    const result = repairSave(save, c)
    expect(result.repairs).toEqual(['enemyHpClamped'])
    expect(runOf(result.save).battle?.enemyHp).toBe(1)
  })

  it('最大値以下なら、そのまま（同じ参照）', () => {
    const save = inBattle()
    const result = repairSave(save, ctx)
    expect(result.save).toBe(save)
    expect(result.repairs).toEqual([])
  })

  it('run がなければ、そのまま（同じ参照）', () => {
    const save = veteran(10)
    expect(repairSave(save, ctx).save).toBe(save)
  })

  it('入力を書き換えない（凍結した値で通る）', () => {
    const save = deepFreeze(inBattle())
    const lower = { ...BALANCE, player: { ...BALANCE.player, baseHp: 1, baseMp: 0 } }
    expect(() => repairSave(save, createGameContext(content, lower))).not.toThrow()
    expect(() => repairSave(save, withoutMonster(forest().bossId))).not.toThrow()
  })
})

describe('repairSave：ゲージと ため（M7 の D7）', () => {
  it('ゲージを gaugeMax に切り詰める', () => {
    const save = inBattle()
    const over: Save = { ...save, run: { ...runOf(save), gauge: 9 } }
    const result = repairSave(over, ctx)
    expect(result.repairs).toEqual(['gaugeClamped'])
    expect(result.save.run?.gauge).toBe(BALANCE.special.gaugeMax)
  })

  it('ひのたま を覚えていないのに ため ていたら捨てる（MP は戻さない）', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const prepared: Save = {
      ...save,
      run: { ...run, battle: { ...run.battle, prepared: 'hinotama' } },
    }
    const result = repairSave(prepared, ctx)
    expect(result.repairs).toEqual(['preparedDropped'])
    expect(result.save.run?.battle?.prepared).toBeNull()
    expect(result.save.run?.mp).toBe(run.mp)
  })

  it('ゲージが足りないのに ひっさつ を ため ていたら捨てる（gaugeMax を上げた場合）', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const prepared: Save = {
      ...save,
      run: { ...run, gauge: 3, battle: { ...run.battle, prepared: 'special' } },
    }
    expect(repairSave(prepared, ctx).repairs).toEqual([])
    const longer = fixtureContext('full', {
      ...BALANCE,
      special: { ...BALANCE.special, gaugeMax: 4 },
    })
    expect(repairSave(prepared, longer).repairs).toEqual(['preparedDropped'])
  })

  it('ジャンル選択・出題中以外で ため があれば捨てる', () => {
    const save = inBattle()
    const run = runOf(save)
    if (run.battle === null) throw new Error('戦闘中ではありません')
    const odd: Save = {
      ...save,
      run: { ...run, gauge: 3, battle: { ...run.battle, phase: 'result', prepared: 'special' } },
    }
    expect(repairSave(odd, ctx).repairs).toEqual(['preparedDropped'])
  })
})
