// ステージ一覧の判断（M13 の D4）。fixtures の森は3ステージ（ザコ 2・1・1、最後の奥にボス）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, enter, runOf, toStageClear, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { stageAction, stageClearSummary, stageSelectView } from './stageView.ts'

const ctx = fixtureContext('full')
const forest = ctx.index.areaById.get('forest')
if (forest === undefined) throw new Error('森がありません')

const view = (save: Save) => stageSelectView(save, forest, ctx)

describe('stageSelectView', () => {
  it('はじめて：ステージ1だけ選べて「つぎは ここ」。ほかは錠。最初はステージ1を選ぶ', () => {
    const v = view(veteran())
    expect(v.stages.map((s) => [s.reachable, s.next, s.cleared, s.boss])).toEqual([
      [true, true, false, false],
      [false, false, false, false],
      [false, false, false, true],
    ])
    expect(v.defaultIndex).toBe(0)
    expect(v.goal).toBeNull()
  })

  it('ステージ1をクリアして出ると、ステージ2まで選べ、一番奥が選ばれる。記録が付く', () => {
    const out = act(toStageClear(enter(veteran(), ctx), ctx), { type: 'exit' }, ctx)
    const v = view(out)
    expect(v.stages.map((s) => s.reachable)).toEqual([true, true, false])
    expect(v.stages[0]).toMatchObject({ cleared: true, next: false })
    expect(v.stages[0]?.record?.fewestQuestions).toBeGreaterThan(0)
    expect(v.stages[1]).toMatchObject({ next: true, cleared: false })
    expect(v.defaultIndex).toBe(1)
  })

  it('クリア済みのエリア（v2 から移した、ステージの記録がない人も）：全部選べてクリアの印。最初はボス', () => {
    const base = veteran()
    const v = view({ ...base, progress: { ...base.progress, clearedAreaIds: ['forest'] } })
    expect(v.stages.every((s) => s.reachable && s.cleared && !s.next)).toBe(true)
    expect(v.defaultIndex).toBe(2)
    expect(v.goal).not.toBeNull()
  })

  it('このエリアの冒険の途中なら、そのステージが選ばれ［続きから］', () => {
    const playing = enter(veteran(), ctx)
    const v = view(playing)
    expect(v.runStageIndex).toBe(0)
    expect(v.defaultIndex).toBe(0)
    expect(stageAction(v, 0, playing)).toBe('continue')
  })
})

describe('stageAction', () => {
  it('まだ行けないステージは押せない。選べるステージは［行く！］', () => {
    const save = veteran()
    const v = view(save)
    expect(stageAction(v, 0, save)).toBe('enter')
    expect(stageAction(v, 1, save)).toBe('none')
  })

  it('ほかのエリアの冒険が続いていれば押せない', () => {
    const playing = enter(veteran(), ctx)
    const other: Save = { ...playing, run: { ...runOf(playing), areaId: 'cave' } }
    const v = view(other)
    expect(v.blocked).toBe(true)
    expect(stageAction(v, 0, other)).toBe('none')
  })
})

describe('stageClearSummary', () => {
  it('ステージクリアの場面だけ：倒した数と、このステージのザコの経験値の和', () => {
    const cleared = toStageClear(enter(veteran(), ctx), ctx)
    const run = runOf(cleared)
    const exp = run.zakoIds.reduce((sum, id) => sum + (ctx.index.monsterById.get(id)?.exp ?? 0), 0)
    expect(stageClearSummary(cleared, ctx)).toEqual({ defeated: 2, exp })
    expect(stageClearSummary(enter(veteran(), ctx), ctx)).toBeNull()
  })
})
