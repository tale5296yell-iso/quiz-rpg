// 自動の［すすむ］の判定（M7 の D5）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, fightUntilEnd, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { shouldAutoAdvance } from './field.ts'

const ctx = fixtureContext('full')

describe('shouldAutoAdvance', () => {
  it('エリアに入った直後（止まる理由なし）は進む', () => {
    const field = act(
      veteran(),
      { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 },
      ctx,
    )
    expect(shouldAutoAdvance(field)).toBe(true)
  })

  it('止まる理由（HP が減った）があっても進む。戦闘中・run なしは進まない（M9、ユーザーの指摘）', () => {
    const entered = act(
      veteran(),
      { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 },
      ctx,
    )
    const battle = act(entered, { type: 'advance' }, ctx)
    expect(shouldAutoAdvance(battle)).toBe(false)
    const won = fightUntilEnd(battle, ctx, true)
    const hurt: Save = { ...won, run: { ...runOf(won), hp: 3 } }
    const field = act(hurt, { type: 'next' }, ctx)
    expect(field.events).toContainEqual(expect.objectContaining({ reasons: ['hurt'] }))
    expect(shouldAutoAdvance(field)).toBe(true)
    expect(shouldAutoAdvance(veteran())).toBe(false)
  })

  it('フィールドでも fieldEntered がなければ（いやし の後・読み込んだ直後）進まない', () => {
    const entered = act(
      veteran(),
      { type: 'startStage', areaId: 'forest', stageIndex: 0, seed: 1 },
      ctx,
    )
    expect(shouldAutoAdvance({ ...entered, events: [] })).toBe(false)
  })
})
