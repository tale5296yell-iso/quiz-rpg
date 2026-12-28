// 仲間の一覧の画面の判断（M20 の D8）。純粋関数。
// エリアの見出しごとに、そのエリアの子（ザコ・レア・ぬし）を、仲間になった順に並べる。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { AllyArt } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import {
  bondCooldown,
  companionInfo,
  isPassiveSkill,
  rankedMaxHp,
  skillCooldown,
  star2Kind,
} from '../../game/party.ts'
import { levelProgress, nextLevelExp } from '../../game/progression.ts'
import { areaMonsterIds, areaRareIds } from '../../game/stages.ts'
import { skillNameOf, skillNoteOf, skillRuleOf } from '../../text/allyArts.ts'
import { skillGrowth } from '../../text/skillGrowth.ts'
import { levelAttackRate } from './attackView.ts'

export type CompanionCard = {
  readonly id: string
  readonly area: Area
  readonly progress: number
  readonly monster: Monster
  readonly level: number
  readonly attackRate: string
  readonly currentHp: number
  readonly maxHp: number
  readonly bond: 1 | 2 | 3
  /** 次の★まで あと何回 来ればよいか（★3 なら null） */
  readonly nextBondIn: number | null
  /** 次の Lv まで あと何（最高 Lv なら null） */
  readonly toNext: number | null
  readonly evolved: boolean
  /** スキルの段（説明文の数を選ぶ。M24 の D3） */
  readonly tier: number
  readonly legacySkill?: boolean
  readonly evolutionLevel: number
  readonly skillGrowth: string
  readonly skillName: string
  readonly skillNote: string
  readonly skillRule: string | null
  /** スキルが使えるまでの正解の数（仲よし・進化で短くなった後の値。連れているだけで効く子は null） */
  readonly skillEvery: number | null
  /** つれていく顔ぶれに入っている */
  readonly inParty: boolean
  /** 仲よしで増えた最大HP（0 なら出さない。何が強くなったかを数字で見せる） */
  readonly maxHpBonus: number
  /** 仲よしの段（★1〜★3）。届いたか、あと何回か、その段の効き目 */
  readonly bondSteps: readonly BondStep[]
  /** ★3 の後に また来たときの かけら（★3 のときだけ出す） */
  readonly star3Shards: number
}

/** 仲よしの段の効き目（画面の文は CompanionsScreen が選ぶ） */
export type BondEffect =
  | { readonly kind: 'joined' }
  | { readonly kind: 'cooldown'; readonly from: number; readonly to: number }
  | { readonly kind: 'maxHp'; readonly percent: number }
  | { readonly kind: 'shards'; readonly amount: number }
  | { readonly kind: 'expRate'; readonly amount: number }
  | { readonly kind: 'star3'; readonly percent: number }

export type BondStep = {
  readonly star: 1 | 2 | 3
  readonly reached: boolean
  /** まだなら あと何回 来ればよいか（届いていれば null） */
  readonly left: number | null
  readonly effect: BondEffect
}

/**
 * 仲よしの段（M20 の D4。いその指摘「仲よしが何か、何が強くなったか分からない」で足した）。
 * ★2 は型とランクで効き目が変わる（K1・M24 の D3）。クールタイムは その子の今の段の値から、仲よしで いくつ短くなるかを見せる
 */
export function bondSteps(
  monster: Monster,
  rank: number,
  tier: number,
  visits: number,
  ctx: GameContext,
  art: AllyArt | null = null,
): BondStep[] {
  const { bond } = ctx.balance
  const percent = Math.round(bond.maxHpRate * 100)
  const kind = star2Kind(monster.skill, rank, ctx.balance, art)
  const base = art?.ct ?? skillCooldown(monster.skill, tier, ctx.balance)
  const star2: BondEffect =
    kind === 'cooldown'
      ? {
          kind: 'cooldown',
          from: base,
          to: bondCooldown(base, monster.skill, rank, 2, ctx.balance, art),
        }
      : kind === 'maxHp'
        ? { kind: 'maxHp', percent }
        : kind === 'shards'
          ? { kind: 'shards', amount: bond.shardsBonus }
          : { kind: 'expRate', amount: bond.expRateBonus }
  const step = (star: 1 | 2 | 3, need: number, effect: BondEffect): BondStep => ({
    star,
    reached: visits >= need,
    left: visits >= need ? null : need - visits,
    effect,
  })
  return [
    step(1, 1, { kind: 'joined' }),
    step(2, bond.star2Visits, star2),
    step(3, bond.star3Visits, { kind: 'star3', percent }),
  ]
}

export type CompanionsView = {
  readonly shards: number
  readonly count: number
  readonly groups: readonly { readonly area: Area; readonly cards: readonly CompanionCard[] }[]
}

export function companionsView(save: Save, ctx: GameContext): CompanionsView {
  const { star2Visits, star3Visits } = ctx.balance.bond
  const owned = save.progress.companions
  const placed = new Set<string>()
  const groups = ctx.content.areas.flatMap((area) => {
    const ids = new Set([...areaMonsterIds(area), ...areaRareIds(area)])
    const cards = owned.flatMap((c) => {
      if (!ids.has(c.id) || placed.has(c.id)) return []
      const info = companionInfo(save, c.id, ctx)
      if (info === null) return []
      placed.add(c.id)
      const next = nextLevelExp(info.level, ctx.balance)
      return [
        {
          id: c.id,
          area,
          progress: levelProgress(c.exp, ctx.balance),
          monster: info.monster,
          level: info.level,
          attackRate: levelAttackRate(info.level, ctx.balance),
          currentHp: save.run?.members.find((m) => m.id === c.id)?.hp ?? info.maxHp,
          maxHp: info.maxHp,
          bond: info.bond,
          nextBondIn:
            info.bond >= 3 ? null : (info.bond === 1 ? star2Visits : star3Visits) - info.visits,
          toNext: next === null ? null : Math.max(0, next - c.exp),
          evolved: info.evolved,
          tier: info.tier,
          legacySkill: info.art === null,
          evolutionLevel: ctx.balance.party.evolveLevel,
          skillGrowth: skillGrowth(info, ctx, 'detail'),
          skillName: skillNameOf(info),
          skillNote: skillNoteOf(info, ctx.balance),
          skillRule: skillRuleOf(info, ctx.balance),
          skillEvery: isPassiveSkill(info.monster.skill) ? null : info.cooldown,
          inParty: save.progress.party.includes(c.id),
          // 仲よしで増えた分（ランクの上乗せは含めない。M24 の D3）
          maxHpBonus: info.maxHp - rankedMaxHp(info.monster, info.level, info.rank, ctx.balance),
          bondSteps: bondSteps(info.monster, info.rank, info.tier, info.visits, ctx, info.art),
          star3Shards: ctx.balance.bond.star3DuplicateShards,
        },
      ]
    })
    return cards.length === 0 ? [] : [{ area, cards }]
  })
  return { shards: save.progress.shards, count: owned.length, groups }
}
