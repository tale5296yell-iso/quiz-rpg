// みとおし（いそ の スキル。M28 の D4）の知らせの文。敵の次の番（spellCast の出来事）から組み立てる純粋関数。
// 何をするか（ためる・たてで防げる・かばう・全体攻撃・ふつう）を1つの吹き出しにする。

import type { GameEvent } from '../../data/saveSchema.ts'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'

export type MitooshiEvent = Extract<GameEvent, { type: 'spellCast'; spell: 'mitooshi' }>

/** みとおし の吹き出しの文（nameOf は仲間の ID から表示名） */
export function mitooshiMessage(event: MitooshiEvent, nameOf: (id: string) => string): string {
  if (event.intent === 'charge') return say(SKILL_BATTLE.mitooshiCharge)
  if (event.intent === 'none' || event.targetIds.length === 0) return say(SKILL_BATTLE.mitooshiNone)
  if (event.shielded) return say(SKILL_BATTLE.mitooshiShielded)
  const strong = event.charged ? say(SKILL_BATTLE.mitooshiStrong) : ''
  const values = { low: event.low, high: event.high, strong }
  const first = event.targetIds[0] ?? ''
  if (event.covered) return say(SKILL_BATTLE.mitooshiCovered, { ...values, target: nameOf(first) })
  if (event.sweep || event.targetIds.length > 1) return say(SKILL_BATTLE.mitooshiSweep, values)
  return say(SKILL_BATTLE.mitooshi, { ...values, target: nameOf(first) })
}
