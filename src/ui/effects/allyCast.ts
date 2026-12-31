// 仲間の技は同じ型でも個体によって絵が違う。効果の対象・抽選は行動前後の差を使い、再判定しない。

import type { GameEvent, RunState, Save } from '../../data/saveSchema.ts'
import type { AllyArt } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import { companionInfo } from '../../game/party.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { type GenreId, SPELL_IDS } from '../../game/types.ts'
import { attackTime } from './attackSequence.ts'

export type AllyCast = {
  readonly name: AllyArt['n']
  readonly caster: string
  readonly durationMs: number
  readonly recipientIndices: readonly number[]
  readonly genres: readonly GenreId[]
  readonly spellBoost: boolean
  readonly surprise?: 'double' | 'starUp'
}

export function allyCast(
  before: RunState | null,
  next: Save,
  event: Extract<GameEvent, { type: 'companionSkill' }>,
  ctx: GameContext,
  fast: boolean,
): AllyCast | undefined {
  const after = next.run
  const caster = event.companionId
  const art = companionInfo(next, caster, ctx)?.art
  // 旧仕様のまま再開した戦闘では、新しい技の絵を出さない。
  if (!before?.battle || !after?.battle || !art) return
  const options = visiblePanels(before.battle)
  const genres = visiblePanels(after.battle).flatMap(({ genre, stars }, i) =>
    genre !== null && (options[i]?.genre !== genre || options[i]?.stars !== stars) ? [genre] : [],
  )
  const recipientIndices = after.members.flatMap((m, i) => {
    const old = before.members.find((a) => a.id === m.id)
    return old && (m.hp > old.hp || m.cooldown < old.cooldown) ? [i] : []
  })
  const kind = art.n === 'びっくり箱' ? after.battle.prepared?.kind : undefined
  return {
    name: art.n,
    caster,
    durationMs: attackTime(1600, fast),
    recipientIndices,
    genres,
    spellBoost: SPELL_IDS.some(
      (id) => (after.spellCooldowns[id] ?? 0) < (before.spellCooldowns[id] ?? 0),
    ),
    surprise: kind === 'double' || kind === 'starUp' ? kind : undefined,
  }
}
