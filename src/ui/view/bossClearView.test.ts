// ぬしのクリアの画面の流れ（M20）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { FIRST_COMPANION, veteran } from '../../../tests/fixtures/play.ts'
import { levelProgress } from '../../game/progression.ts'
import { clearPages, clearRecords, clearTiming, progressBefore } from './bossClearView.ts'
import type { OutcomeView } from './outcomeView.ts'

const cleared = (firstClear: boolean): NonNullable<OutcomeView['cleared']> => ({
  firstClear,
  newRecords: ['bestCombo', 'fewestQuestions', 'noDamageClear'],
  combo: 5,
  questions: 18,
  noDamage: true,
})

describe('clearPages', () => {
  it('はじめては「勝った → もらった もの」、覚えたときだけ「新しい スキル」を足す', () => {
    expect(clearPages({ cleared: cleared(true), spellsLearned: [] })).toEqual(['win', 'gains'])
    expect(clearPages({ cleared: cleared(true), spellsLearned: ['yobinaoshi'] })).toEqual([
      'win',
      'gains',
      'spell',
    ])
  })
  it('物語の1枚は「もらった もの」の後。2回目からは出さない（M22 の D3）', () => {
    expect(clearPages({ cleared: cleared(true), spellsLearned: ['yobinaoshi'] }, 2)).toEqual([
      'win',
      'gains',
      'story',
      'story',
      'spell',
    ])
    expect(clearPages({ cleared: cleared(false), spellsLearned: [] }, 3)).toEqual(['again'])
  })
  it('2回目からは1枚だけ', () => {
    expect(clearPages({ cleared: cleared(false), spellsLearned: [] })).toEqual(['again'])
  })
})

describe('clearRecords', () => {
  it('新記録は2回目からだけ出す（はじめてはほぼ必ず付くため）。ノーダメージは札で出すので入れない', () => {
    expect(clearRecords({ cleared: cleared(true) })).toEqual([])
    expect(clearRecords({ cleared: cleared(false) })).toEqual(['bestCombo', 'fewestQuestions'])
  })
})

describe('clearTiming', () => {
  it('順に出る枚だけ、途中で押すと全部出す。動きを減らす設定と、何もない2回目は、待たせない', () => {
    expect(clearTiming('gains', false, false).revealMs).toBeGreaterThan(0)
    expect(clearTiming('again', true, false).revealMs).toBeGreaterThan(0)
    expect(clearTiming('again', false, false).revealMs).toBe(0)
    expect(clearTiming('gains', true, true).revealMs).toBe(0)
    expect(clearTiming('win', true, false).revealMs).toBe(0)
  })
})

describe('progressBefore', () => {
  const ctx = fixtureContext('full')
  const level2 = ctx.balance.expTable[1] ?? 0
  it('上がっていない子は、もらう前の進みから。上がった子は 0 から', () => {
    const save = veteran(level2 + 4)
    expect(progressBefore(save, FIRST_COMPANION, { exp: 3, levelUps: [] }, ctx)).toBe(
      levelProgress(level2 + 1, ctx.balance),
    )
    const up = { id: FIRST_COMPANION, name: '', monster: null, to: 2, maxHpGain: 1, evolved: false }
    expect(progressBefore(save, FIRST_COMPANION, { exp: 3, levelUps: [up] }, ctx)).toBe(0)
  })
})
