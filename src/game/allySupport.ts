// 同じ計算を発動前の表示と発動時に使う。短縮するのは実際に残っている分だけ。
import type { BattleState, RunState, Save } from '../data/saveSchema.ts'
import type { AllyArt } from './balance.ts'
import type { GameContext } from './context.ts'
import { activeMembers, companionInfo, type Member } from './party.ts'
import { ceilByRate } from './rate.ts'
import { type CompanionSkillId, SPELL_IDS, type SpellId } from './types.ts'

export function supportGroup(skill: CompanionSkillId | undefined) {
  if (skill === 'cheer' || skill === 'resetAllies') return 'ally'
  if (skill === 'quickRead' || skill === 'resetSpells' || skill === 'surpriseBox') return 'spell'
  return null
}

// 仲間のIDとは重ならない印。仲間の短縮技と潮の合図は、どちらかを1問に1回。
export const TIDE_USER = 'iso:shionoaizu'

export function usedSupport(battle: BattleState, group: 'ally' | 'spell', ctx: GameContext) {
  return battle.skillUsers.some((id) =>
    id === TIDE_USER
      ? group === 'ally'
      : supportGroup(ctx.index.monsterById.get(id)?.skill) === group,
  )
}

export function canAdvance(skill: CompanionSkillId | undefined) {
  return skill !== 'tailwind' && !supportGroup(skill)
}

function cutTargets(run: RunState, ctx: GameContext) {
  return activeMembers(run.members).filter(
    (m) => m.cooldown > 0 && canAdvance(ctx.index.monsterById.get(m.id)?.skill),
  )
}

/** 待ちがある仲間だけ。応援と同様、短縮技を持つ子のスキルは早めない。 */
export function tidePlan(run: RunState, ctx: GameContext) {
  if (!run.battle || usedSupport(run.battle, 'ally', ctx)) return null
  const targets = cutTargets(run, ctx)
  if (!targets.length) return null
  const { amount } = ctx.balance.spells.shionoaizu
  return run.members.map((m) =>
    targets.includes(m) ? { ...m, cooldown: Math.max(0, m.cooldown - amount) } : m,
  )
}

export function pausesOnBoost(save: Save, id: string, ctx: GameContext) {
  if (save.run?.battle?.prepared?.kind !== 'double') return false
  const art = companionInfo(save, id, ctx)?.art
  return (
    !!art &&
    [
      '2倍',
      '何度でも',
      '負けない2倍',
      '本気',
      'びっくり箱',
      '応援',
      '知恵の教え',
      '湯けむり',
      'もう一押し',
    ].includes(art.n)
  )
}

export function limitedSpell(s: SpellId) {
  return s === 'mamorinotate' || s === 'iyashi' || s === 'attakasupu'
}

function ratio(save: Save, m: Member, ctx: GameContext) {
  return m.hp / (companionInfo(save, m.id, ctx)?.maxHp ?? m.hp)
}

function heal(save: Save, m: Member, rate: number, ctx: GameContext) {
  const max = companionInfo(save, m.id, ctx)?.maxHp ?? m.hp
  return { ...m, hp: Math.min(max, m.hp + ceilByRate(max, rate)) }
}

type Support = Pick<RunState, 'members' | 'spellCooldowns' | 'spellCuts'>
export function supportPlan(
  save: Save,
  run: RunState,
  battle: BattleState,
  by: string,
  art: AllyArt,
  evolved: boolean,
  ctx: GameContext,
): Support | null {
  const kind = supportGroup(ctx.index.monsterById.get(by)?.skill)
  if (!kind || usedSupport(battle, kind, ctx)) return null
  const rules = ctx.balance.allyRules
  let members = run.members
  const spellCooldowns = { ...run.spellCooldowns }
  const spellCuts = { ...run.spellCuts }
  if (kind === 'ally') {
    const targets = cutTargets(run, ctx)
    if (!targets.length) return null
    if (art.n === '湯けむり')
      targets.sort((a, b) => ratio(save, a, ctx) - ratio(save, b, ctx)).splice(1)
    if (art.n === 'もう一押し') targets.sort((a, b) => b.cooldown - a.cooldown).splice(1)
    members = members.map((m) => {
      if (!targets.includes(m)) return m
      const amount = art.n === '応援' ? art.amt : art.n === '湯けむり' ? rules.steamCut : m.cooldown
      const changed = art.n === '湯けむり' ? heal(save, m, art.amt / 100, ctx) : m
      return { ...changed, cooldown: Math.max(0, m.cooldown - amount) }
    })
    return { members, spellCooldowns, ...(run.spellCuts ? { spellCuts } : {}) }
  }
  let changed = false
  for (const s of SPELL_IDS) {
    const left = spellCooldowns[s] ?? 0
    if (!left || ctx.balance.spells[s].perStage) continue
    let amount = art.n === '直し屋' ? left : art.amt
    if (
      (art.n === '傘のしずく' && s === 'mamorinotate') ||
      (art.n === '聞き耳' && s === 'futatsukeshi')
    )
      amount = art.extra
    if (art.n === '聞き耳' && s === 'betsunomichi') amount = rules.earSwap[evolved ? 1 : 0]
    const cut = Math.min(
      amount,
      left,
      limitedSpell(s) ? rules.cutLimit - (spellCuts[s] ?? 0) : left,
    )
    if (cut <= 0) continue
    changed = true
    if (limitedSpell(s)) spellCuts[s] = (spellCuts[s] ?? 0) + cut
    if (cut === left) delete spellCooldowns[s]
    else spellCooldowns[s] = left - cut
    if (art.n === '傘のしずく' && s === 'mamorinotate') {
      const patient = activeMembers(members).sort(
        (a, b) => ratio(save, a, ctx) - ratio(save, b, ctx),
      )[0]
      members = members.map((m) => (m === patient ? heal(save, m, rules.dropsHeal, ctx) : m))
    }
  }
  return changed ? { members, spellCooldowns, spellCuts } : null
}
