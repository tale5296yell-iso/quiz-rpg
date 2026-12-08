// 自動の［すすむ］の判定（M7 の D5）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, fightUntilEnd, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { shouldAutoAdvance } from './field.ts'

const ctx = fixtureContext('full')

describe('shouldAutoAdvance', () => {
  it('エリアに入った直後（止まる理由なし）は進む', () => {
    const field = act(veteran(), { type: 'startArea', areaId: 'forest', seed: 1 }, ctx)
    expect(shouldAutoAdvance(field)).toBe(true)
  })

  it('止まる理由があれば進まない。戦闘中・run なしも進まない', () => {
    const entered = act(veteran(), { type: 'startArea', areaId: 'forest', seed: 1 }, ctx)
    const battle = act(entered, { type: 'advance' }, ctx)
    expect(shouldAutoAdvance(battle)).toBe(false)
    const won = fightUntilEnd(battle, ctx, true)
    const hurt: Save = { ...won, run: { ...runOf(won), hp: 3 } }
    expect(shouldAutoAdvance(act(hurt, { type: 'next' }, ctx))).toBe(false)
    expect(shouldAutoAdvance(veteran())).toBe(false)
  })

  it('フィールドでも fieldEntered がなければ（いやし の後・読み込んだ直後）進まない', () => {
    const entered = act(veteran(), { type: 'startArea', areaId: 'forest', seed: 1 }, ctx)
    expect(shouldAutoAdvance({ ...entered, events: [] })).toBe(false)
  })
})
