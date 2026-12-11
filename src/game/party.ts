// 仲間（M19 の N1〜N4・N12、D4・D5・D7）。レベル・最大HP・スキルの クールタイムは保存せず、経験値から計算する。
// 純粋関数。保存の書き換えは run.ts の step が行う。

import type { RunState, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { levelFromExp } from './progression.ts'
import { floorByRate } from './rate.ts'
import {
  type ActiveSkillId,
  type CompanionSkillId,
  type GenreId,
  PASSIVE_SKILL_IDS,
  type PassiveSkillId,
} from './types.ts'

export type Member = RunState['members'][number]

/** 仲間の最大HP（型の base ＋ perLevel ×（Lv − 1）） */
export function companionMaxHp(monster: Monster, level: number, balance: Balance): number {
  const type = balance.party.hpTypes[monster.hpType]
  return type.base + type.perLevel * (level - 1)
}

/** スキルが進化しているか（Lv が evolveLevel に届いた） */
export function isEvolved(level: number, balance: Balance): boolean {
  return level >= balance.party.evolveLevel
}

export function isPassiveSkill(skill: CompanionSkillId): skill is PassiveSkillId {
  return (PASSIVE_SKILL_IDS as readonly CompanionSkillId[]).includes(skill)
}

/** 使った後に要る正解の数（進化していれば短い方）。つれているだけで効くスキルは 0 */
export function skillCooldown(skill: CompanionSkillId, level: number, balance: Balance): number {
  if (isPassiveSkill(skill)) return 0
  const s = balance.party.skills[skill satisfies ActiveSkillId]
  return isEvolved(level, balance) ? s.evolvedCooldown : s.cooldown
}

/** 仲間の経験値（いなければ 0） */
export function companionExp(save: Save, id: string): number {
  return save.progress.companions.find((c) => c.id === id)?.exp ?? 0
}

export function companionLevel(save: Save, id: string, balance: Balance): number {
  return levelFromExp(companionExp(save, id), balance)
}

/** 仲間1匹の、今の値 */
export type CompanionInfo = {
  readonly id: string
  readonly monster: Monster
  readonly level: number
  readonly maxHp: number
  readonly cooldown: number
  readonly evolved: boolean
}

export function companionInfo(save: Save, id: string, ctx: GameContext): CompanionInfo | null {
  const monster = ctx.index.monsterById.get(id)
  if (monster === undefined) return null
  const level = companionLevel(save, id, ctx.balance)
  return {
    id,
    monster,
    level,
    maxHp: companionMaxHp(monster, level, ctx.balance),
    cooldown: skillCooldown(monster.skill, level, ctx.balance),
    evolved: isEvolved(level, ctx.balance),
  }
}

export function isFainted(member: Member): boolean {
  return member.hp === 0
}

/** 気絶していない子 */
export function activeMembers(members: readonly Member[]): Member[] {
  return members.filter((m) => !isFainted(m))
}

/** 全員 気絶した（空の顔ぶれは負けにしない。知恵比べのため。M19 の D5） */
export function allFainted(members: readonly Member[]): boolean {
  return members.length > 0 && members.every(isFainted)
}

/** 気絶していない つれている子の得意のジャンル（重複なし、並びは顔ぶれの順） */
export function activeFavorites(members: readonly Member[], ctx: GameContext): GenreId[] {
  const genres: GenreId[] = []
  for (const m of activeMembers(members)) {
    const g = ctx.index.monsterById.get(m.id)?.favorite
    if (g !== undefined && !genres.includes(g)) genres.push(g)
  }
  return genres
}

/** ステージの頭の顔ぶれ（全快。スキルは要る正解の数から） */
export function freshMembers(save: Save, ids: readonly string[], ctx: GameContext): Member[] {
  return ids.flatMap((id) => {
    const info = companionInfo(save, id, ctx)
    return info === null ? [] : [{ id, hp: info.maxHp, cooldown: info.cooldown }]
  })
}

/** 全快（ボスに再挑戦。HP を最大に、気絶から戻す。スキルの クールタイムは残す） */
export function healedMembers(save: Save, members: readonly Member[], ctx: GameContext): Member[] {
  return members.map((m) => {
    const info = companionInfo(save, m.id, ctx)
    return info === null ? m : { ...m, hp: info.maxHp }
  })
}

/** 顔ぶれの最大HP の合計と、今の HP の合計（ミッションの keepHp） */
export function partyHpTotals(
  save: Save,
  members: readonly Member[],
  ctx: GameContext,
): { readonly hp: number; readonly maxHp: number } {
  let hp = 0
  let maxHp = 0
  for (const m of members) {
    hp += m.hp
    maxHp += companionInfo(save, m.id, ctx)?.maxHp ?? m.hp
  }
  return { hp, maxHp }
}

/**
 * つれている子の けいけんアップ の倍率（いちばん大きいもの。いなければ 1）。気絶していても効く
 */
export function expRateOf(save: Save, members: readonly Member[], ctx: GameContext): number {
  let rate = 1
  for (const m of members) {
    const info = companionInfo(save, m.id, ctx)
    if (info === null || info.monster.skill !== 'expUp') continue
    const s = ctx.balance.party.skills.expUp
    rate = Math.max(rate, info.evolved ? s.evolvedRate : s.rate)
  }
  return rate
}

/** 勝ったときに、つれている子が1匹ずつ もらう経験値（けいけんアップ の倍率を乗せて切り捨て。run.ts の gainExp と同じ） */
export function victoryExp(
  save: Save,
  members: readonly Member[],
  amount: number,
  ctx: GameContext,
): number {
  return floorByRate(amount, expRateOf(save, members, ctx))
}

/** 勝ったときの見込み：つれている子ごとの経験値と、上がった後の Lv（上がらなければ null）。結果表示の次の札が使う */
export type VictoryGain = {
  readonly id: string
  readonly exp: number
  readonly levelTo: number | null
}

export function victoryGains(
  save: Save,
  members: readonly Member[],
  amount: number,
  ctx: GameContext,
): readonly VictoryGain[] {
  const exp = victoryExp(save, members, amount, ctx)
  return members.map((m) => {
    const before = companionLevel(save, m.id, ctx.balance)
    const after = levelFromExp(companionExp(save, m.id) + exp, ctx.balance)
    return { id: m.id, exp, levelTo: after > before ? after : null }
  })
}

/** 仲間の中で、いちばん高い Lv（仲間がいなければ null。プレイヤーの選択の画面） */
export function highestCompanionLevel(save: Save, balance: Balance): number | null {
  if (save.progress.companions.length === 0) return null
  return Math.max(...save.progress.companions.map((c) => levelFromExp(c.exp, balance)))
}
