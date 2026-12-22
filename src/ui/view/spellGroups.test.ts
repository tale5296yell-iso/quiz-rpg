import { expect, it } from 'vitest'
import { SPELL_IDS } from '../../game/types.ts'
import { spellGroups } from './spellGroups.ts'

const all = SPELL_IDS.map((spell) => ({
  spell,
  castable: spell === 'iyashi',
  wait: 0,
  waitMax: 4,
  perStage: false,
  reason: null,
}))
it('全スキルを一度ずつ、4つの目的に分ける', () => {
  const groups = spellGroups(all)
  expect(groups.map((g) => [g.id, g.skills.length, g.ready])).toEqual([
    ['heal', 3, 1],
    ['guard', 4, 0],
    ['genre', 3, 0],
    ['quiz', 3, 0],
  ])
  expect(groups.flatMap((g) => g.skills.map((s) => s.spell)).sort()).toEqual([...SPELL_IDS].sort())
})
it('未習得の技や空の分類は出さず、使えない技も説明用に残す', () => {
  const groups = spellGroups(all.filter((s) => s.spell === 'miyaburu' || s.spell === 'iyashi'))
  expect(groups.map((g) => g.id)).toEqual(['heal', 'genre'])
  expect(groups[1]?.skills[0]?.spell).toBe('miyaburu')
  expect(spellGroups([])).toEqual([])
})
