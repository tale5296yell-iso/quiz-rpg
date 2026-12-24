// ぬしの技は「ため」と「かばう」の残り回数とは独立。判定は解答時と復元時で共用する。
import type { BattleState, Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { companionInfo, type Member, tierValue } from './party.ts'
import type { CompanionSkillId } from './types.ts'

const effects = ['tailwind', 'iceHeart', 'shadowHide'] as const
type Effect = (typeof effects)[number]
type Active = BattleState[Effect]

export function isTimedEffect(skill: CompanionSkillId): skill is Effect {
  return skill === 'tailwind' || skill === 'iceHeart' || skill === 'shadowHide'
}

export function duration(skill: Effect, evolved: boolean, ctx: GameContext): number {
  const rule = ctx.balance.party.skills[skill]
  return evolved ? rule.evolvedUses : rule.uses
}

function singleTurnGuard(save: Save, id: string, ctx: GameContext) {
  const info = companionInfo(save, id, ctx)
  return (
    info?.monster.skill === 'endure' || info?.art?.n === '大きな傘' || info?.art?.n === '星の守り'
  )
}

function hasGuard(save: Save, battle: BattleState, ctx: GameContext) {
  return (
    battle.skillUsers.some((id) => singleTurnGuard(save, id, ctx)) ||
    (!!battle.prepared && companionInfo(save, battle.prepared.by, ctx)?.art?.n === '星の守り')
  )
}

export function guardConflict(
  save: Save,
  battle: BattleState,
  id: string,
  skill: CompanionSkillId,
  ctx: GameContext,
) {
  if (skill === 'iceHeart' || skill === 'shadowHide') return hasGuard(save, battle, ctx)
  return !!(battle.iceHeart || battle.shadowHide) && singleTurnGuard(save, id, ctx)
}

export function skippedBy(battle: BattleState, miss: boolean) {
  if (miss && battle.iceHeart) return 'iceHeart'
  if (battle.shadowHide) return 'shadowHide'
  return null
}

function spend(effect: Active, consume: boolean, members: readonly Member[]): Active {
  if (!effect || !members.some((m) => m.id === effect.by && m.hp > 0)) return null
  if (!consume) return effect
  return effect.left === 1 ? null : { ...effect, left: effect.left - 1 }
}

/** 解答結果と交代に共通。交代は残数を減らさず、離脱した仲間の効果だけを消す。 */
export function remainingEffects(
  battle: BattleState,
  members: readonly Member[],
  action: 'swap' | 'correct' | 'miss' | 'win',
): Pick<BattleState, Effect> {
  const active = action === 'win' ? [] : members
  const skip = action === 'swap' ? null : skippedBy(battle, action === 'miss')
  return {
    tailwind: spend(battle.tailwind, action !== 'swap', active),
    iceHeart: spend(battle.iceHeart, skip === 'iceHeart', active),
    shadowHide: spend(battle.shadowHide, skip === 'shadowHide', active),
  }
}

/** 移行・読込・書き出し復元の共通検査。効果を捏造した保存を修復前に拒否する。 */
export function validEffects(save: Save, ctx: GameContext) {
  const run = save.run,
    b = run?.battle
  if (!run || !b) return true
  if ((b.iceHeart || b.shadowHide) && hasGuard(save, b, ctx)) return false
  const settled =
    run.legacySkills || b.isTutorial || b.phase === 'won' || b.phase === 'lost' || b.enemyHp === 0
  function owner(id: string) {
    if (
      settled ||
      !run?.members.some((m) => m.id === id && m.hp > 0) ||
      !save.progress.companions.some((m) => m.id === id)
    )
      return null
    return companionInfo(save, id, ctx)
  }
  for (const skill of effects) {
    const effect = b[skill]
    if (!effect) continue
    const info = owner(effect.by)
    if (!info || info.monster.skill !== skill || effect.left > duration(skill, info.evolved, ctx))
      return false
  }
  if (b.cover && ctx.index.monsterById.get(b.cover.by)?.skill === 'guardCircle') {
    const info = owner(b.cover.by)
    if (!info || b.cover.left > tierValue(ctx.balance.party.skills.guardCircle, info.tier).times)
      return false
  }
  return true
}
