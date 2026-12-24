import { describe, expect, it } from 'vitest'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { type MitooshiEvent, mitooshiMessage } from './mitooshiView.ts'

const base: MitooshiEvent = {
  type: 'spellCast',
  spell: 'mitooshi',
  intent: 'attack',
  targetIds: ['a'],
  low: 4,
  high: 6,
  sweep: false,
  charged: false,
  shielded: false,
  covered: false,
}
const nameOf = (id: string) => (id === 'a' ? 'モココ' : '？')

describe('みとおし の知らせ（M28 の D4）', () => {
  it('ふつうの攻撃は、当たる子と量の幅。ためた後は「つよい」', () => {
    expect(mitooshiMessage(base, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshi, { target: 'モココ', low: 4, high: 6, strong: '' }),
    )
    expect(mitooshiMessage({ ...base, charged: true }, nameOf)).toContain(
      say(SKILL_BATTLE.mitooshiStrong),
    )
  })

  it('ためる・たて・かばう・全体攻撃は、それぞれの文', () => {
    expect(mitooshiMessage({ ...base, intent: 'charge', targetIds: [] }, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshiCharge),
    )
    expect(mitooshiMessage({ ...base, shielded: true }, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshiShielded),
    )
    expect(mitooshiMessage({ ...base, covered: true }, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshiCovered, { target: 'モココ', low: 4, high: 6, strong: '' }),
    )
    expect(mitooshiMessage({ ...base, sweep: true, targetIds: ['a', 'b'] }, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshiSweep, { low: 4, high: 6, strong: '' }),
    )
    expect(mitooshiMessage({ ...base, intent: 'none', targetIds: [] }, nameOf)).toBe(
      say(SKILL_BATTLE.mitooshiNone),
    )
  })
})

it('守りの輪で単体攻撃を分けるとき、全員にかかる値を知らせる', () => {
  expect(mitooshiMessage({ ...base, targetIds: ['a', 'b'] }, nameOf)).toBe(
    say(SKILL_BATTLE.mitooshiSweep, { low: 4, high: 6, strong: '' }),
  )
})
