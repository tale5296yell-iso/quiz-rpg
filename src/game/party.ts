// 仲間（M19 の N1〜N4・N12、D4・D5・D7）。レベル・最大HP・スキルの クールタイムは保存せず、経験値から計算する。
// 純粋関数。保存の書き換えは run.ts の step が行う。

import type { RunState, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { at } from './array.ts'
import type { AllyArt, Balance, Tiered } from './balance.ts'
import type { GameContext } from './context.ts'
import { levelFromExp } from './progression.ts'
import { ceilByRate, floorByRate } from './rate.ts'
import { modernSkills } from './skillRules.ts'
import {
  type ActiveSkillId,
  type BondStar2Kind,
  type CompanionSkillId,
  type GenreId,
  PARTY_SIZE_MAX,
  PASSIVE_SKILL_IDS,
  type PassiveSkillId,
  TIERED_SKILL_IDS,
  type TieredSkillId,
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

/** 段で値が変わる型か（ランクの型。M24 の D3） */
export function isTieredSkill(skill: CompanionSkillId): skill is TieredSkillId {
  return (TIERED_SKILL_IDS as readonly CompanionSkillId[]).includes(skill)
}

/** その子のランク（ふるさとのエリアの順から。M24 の D3。索引に無ければ 1） */
export function rankOf(id: string, ctx: GameContext): number {
  return ctx.index.rankById.get(id) ?? 1
}

/**
 * スキルの段（M24 の D3）：ランクの型は ランク ＋ 進化（0 か 1）。
 * ぬしの技・レアの型は段を数えない（進化していなければ 1、していれば 2。今までの「進化したか」と同じ）
 */
export function skillTier(skill: CompanionSkillId, rank: number, evolved: boolean): number {
  return (isTieredSkill(skill) ? rank : 1) + (evolved ? 1 : 0)
}

/** 段の値（段が fromTier より下なら いちばん下、上に足りなければ いちばん上の値） */
export function tierValue<S extends Tiered<unknown>>(tiered: S, tier: number): S['tiers'][number] {
  const index = Math.min(tiered.tiers.length - 1, Math.max(0, tier - tiered.fromTier))
  return at(tiered.tiers, index)
}

/** 使った後に要る正解の数（段から。M24 の D3）。つれているだけで効くスキルは 0 */
export function skillCooldown(skill: CompanionSkillId, tier: number, balance: Balance): number {
  if (isPassiveSkill(skill)) return 0
  if (isTieredSkill(skill)) return tierValue(balance.party.skills[skill], tier).cooldown
  const s = balance.party.skills[skill satisfies ActiveSkillId]
  return tier >= 2 ? s.evolvedCooldown : s.cooldown
}

/** ランクの最大HP の上乗せの割合（M24 の D3。足りなければ最後の値） */
export function rankHpBonus(rank: number, balance: Balance): number {
  const bonuses = balance.party.rankHpBonus
  if (bonuses.length === 0) return 0
  return at(bonuses, Math.min(bonuses.length - 1, Math.max(0, rank - 1)))
}

/** 仲よし★（来た回数から。1〜3。M20 の D4） */
export function bondOf(visits: number, balance: Balance): 1 | 2 | 3 {
  if (visits >= balance.bond.star3Visits) return 3
  if (visits >= balance.bond.star2Visits) return 2
  return 1
}

export function allyArt(
  id: string,
  evolved: boolean,
  balance: Balance,
  family?: CompanionSkillId,
): AllyArt | null {
  const pair = balance.allyArts[id]
  if (!pair || (family !== undefined && pair.family !== family)) return null
  return evolved ? pair.after : pair.before
}

/** 仲よし★2 の効き目の種類（型とランクで決まる。K1・M24 の D3。画面の説明も読む） */
export function star2Kind(
  skill: CompanionSkillId,
  rank: number,
  balance: Balance,
  art: AllyArt | null = null,
): BondStar2Kind {
  const kinds = balance.bond.star2[skill]
  const kind =
    typeof kinds === 'string' ? kinds : at(kinds, Math.min(kinds.length - 1, Math.max(0, rank - 1)))
  // 進化で待ちが下限に届いた子と「傘のしずく」は短縮の代わりに最大HPを上げる。
  if (kind === 'cooldown' && art && (art.ct <= balance.bond.cooldownMin || art.n === '傘のしずく'))
    return 'maxHp'
  return kind
}

/** 仲よし★で短くなった クールタイム（★2 が cooldown の型だけ。下限 cooldownMin。もとが下限より短ければ そのまま） */
export function bondCooldown(
  base: number,
  skill: CompanionSkillId,
  rank: number,
  bond: number,
  balance: Balance,
  art: AllyArt | null = null,
): number {
  if (bond < 2 || star2Kind(skill, rank, balance, art) !== 'cooldown' || base === 0) return base
  return Math.max(Math.min(base, balance.bond.cooldownMin), base - balance.bond.cooldownCut)
}

/** ランクの上乗せだけを入れた最大HP（仲よし★の上乗せの前。画面の「仲よしで増えた分」の もと。M24 の D3） */
export function rankedMaxHp(
  monster: Monster,
  level: number,
  rank: number,
  balance: Balance,
): number {
  return ceilByRate(companionMaxHp(monster, level, balance), 1 + rankHpBonus(rank, balance))
}

/** 仲間の経験値（いなければ 0） */
export function companionExp(save: Save, id: string): number {
  return save.progress.companions.find((c) => c.id === id)?.exp ?? 0
}

export function companionLevel(save: Save, id: string, balance: Balance): number {
  return levelFromExp(companionExp(save, id), balance)
}

/** 仲間1匹の、今の値（★と効き目は、ここ1か所で求める。M20 の D4、計画レビュー EN 参考1） */
export type CompanionInfo = {
  readonly id: string
  readonly monster: Monster
  /** 技の個別設定。旧ステージの途中では従来の型と段を使う */
  readonly art: AllyArt | null
  readonly level: number
  /** 来た回数と仲よし★（M20 の D4） */
  readonly visits: number
  readonly bond: 1 | 2 | 3
  /** 仲よし★の上乗せを入れた最大HP */
  readonly maxHp: number
  /** 仲よし★で短くなった クールタイム（つれているだけで効くスキルは 0） */
  readonly cooldown: number
  readonly evolved: boolean
  /** ランク（ふるさとのエリアの順から。画面には出さない。M24 の D3） */
  readonly rank: number
  /**
   * スキルの段（ランクの型は ランク ＋ 進化。ぬしの技・レアの型は 1 ＋ 進化。M24 の D3）。
   * 効き目の数・説明文・仲よし★2 の札は、ここから出す
   */
  readonly tier: number
  /** かけらあつめ：ステージクリアで もらう かけら（ほかの型は 0） */
  readonly shardsAmount: number
  /** けいけんアップ：経験値の倍率（ほかの型は 1） */
  readonly expRate: number
}

export function companionInfo(save: Save, id: string, ctx: GameContext): CompanionInfo | null {
  const monster = ctx.index.monsterById.get(id)
  if (monster === undefined) return null
  const level = companionLevel(save, id, ctx.balance)
  const visits = save.progress.companions.find((c) => c.id === id)?.visits ?? 1
  return companionAtLevel(monster, level, visits, modernSkills(save), ctx)
}

/** 進化前後の比較にも、戦闘と同じ仲良し補正を使う。 */
export function companionAtLevel(
  monster: Monster,
  level: number,
  visits: number,
  modern: boolean,
  ctx: GameContext,
): CompanionInfo {
  const { balance } = ctx
  const { id } = monster
  const bond = bondOf(visits, balance)
  const evolved = isEvolved(level, balance)
  const rank = rankOf(id, ctx)
  const tier = skillTier(monster.skill, rank, evolved)
  const art = modern ? allyArt(id, evolved, balance, monster.skill) : null
  const star2 = bond >= 2 ? star2Kind(monster.skill, rank, balance, art) : null
  const hpSteps = (bond >= 3 ? 1 : 0) + (star2 === 'maxHp' ? 1 : 0)
  const shards = balance.party.skills.shards
  const expUp =
    art?.n === '巣立ち'
      ? balance.allyRules.fledgling
      : art?.n === '流れ星'
        ? balance.allyRules.shootingStar
        : balance.party.skills.expUp
  return {
    id,
    monster,
    art,
    level,
    visits,
    bond,
    // ランクの上乗せと仲よし★の上乗せは足す（★3 の ランク2 の子は ＋20%。切り上げ。M24 の D3）
    maxHp: ceilByRate(
      companionMaxHp(monster, level, balance),
      1 + rankHpBonus(rank, balance) + balance.bond.maxHpRate * hpSteps,
    ),
    cooldown: bondCooldown(
      art?.ct ?? skillCooldown(monster.skill, tier, balance),
      monster.skill,
      rank,
      bond,
      balance,
      art,
    ),
    evolved,
    rank,
    tier,
    shardsAmount:
      monster.skill !== 'shards'
        ? 0
        : (evolved ? shards.evolvedAmount : shards.amount) +
          (star2 === 'shards' ? balance.bond.shardsBonus : 0),
    expRate:
      monster.skill !== 'expUp'
        ? 1
        : (evolved ? expUp.evolvedRate : expUp.rate) +
          (star2 === 'expRate' ? balance.bond.expRateBonus : 0),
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
 * 使える倍率を配布先ごとに集める。気絶は問わず、巣立ちの同レベルは顔ぶれの先頭優先。
 * レベルアップで配布先が変わらないように、全員の加算前に決める。
 */
function expBonuses(save: Save, members: readonly Member[], ctx: GameContext) {
  let common = 1
  let fledgling = 1
  let reserve = 1
  let youngest: CompanionInfo | null = null
  for (const m of members) {
    const info = companionInfo(save, m.id, ctx)
    if (!info) continue
    if (!youngest || info.level < youngest.level) youngest = info
    if (info.art?.n === '巣立ち') fledgling = Math.max(fledgling, info.expRate)
    else if (info.art?.n === '流れ星') reserve = Math.max(reserve, info.expRate)
    else common = Math.max(common, info.expRate)
  }
  return { common, fledgling, reserve, youngest: youngest?.id }
}

/** 顔ぶれ全体にかかる経験アップの倍率 */
export function expRateOf(save: Save, members: readonly Member[], ctx: GameContext): number {
  return expBonuses(save, members, ctx).common
}

/**
 * 経験値の表示と配布で共用。対象に効く最大の倍率を一度だけ掛けて切り捨て、
 * 控えにはさらに控えの割合を掛けて切り捨てる。full は顔ぶれ共通の経験値。
 */
export function victoryRewards(
  save: Save,
  members: readonly Member[],
  amount: number,
  ctx: GameContext,
): { readonly full: number; readonly forId: (id: string) => number } {
  const { common, fledgling, reserve, youngest } = expBonuses(save, members, ctx)
  const full = floorByRate(amount, common)
  const raised = floorByRate(amount, Math.max(common, fledgling))
  const bench = floorByRate(
    floorByRate(amount, Math.max(common, reserve)),
    ctx.balance.party.notTakenExpRate,
  )
  const taken = new Set(members.map((m) => m.id))
  return { full, forId: (id) => (id === youngest ? raised : taken.has(id) ? full : bench) }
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
  const rewards = victoryRewards(save, members, amount, ctx)
  return members.map((m) => {
    const exp = rewards.forId(m.id)
    const before = companionLevel(save, m.id, ctx.balance)
    const after = levelFromExp(companionExp(save, m.id) + exp, ctx.balance)
    return { id: m.id, exp, levelTo: after > before ? after : null }
  })
}

/**
 * 顔ぶれ（ids）の平均 Lv（切り捨て。だれもいなければ null）。
 * ステージ一覧の「今の 仲間 Lv」（目安 Lv と同じ物差し）と、sim の --guide で使う（M25 の D6）
 */
export function averageLevel(save: Save, ids: readonly string[], balance: Balance): number | null {
  if (ids.length === 0) return null
  const sum = ids.reduce((total, id) => total + companionLevel(save, id, balance), 0)
  return Math.floor(sum / ids.length)
}

/** 仲間の中で、いちばん高い Lv（仲間がいなければ null。プレイヤーの選択の画面） */
export function highestCompanionLevel(save: Save, balance: Balance): number | null {
  if (save.progress.companions.length === 0) return null
  return Math.max(...save.progress.companions.map((c) => levelFromExp(c.exp, balance)))
}

/**
 * いつもの顔ぶれ（progress.party）を決める（ステージ一覧で選び直したとき。M25 の いその指摘 2026-12-17：
 * 前は「スタート！」で始めるまで保存に書かず、選び直してエリアを出ると前の顔ぶれに戻っていた）。
 * 3匹まで・重ならない・仲間にいてコンテンツにある子だけ。空（全員外す。「仲間を 選んでね」）は、続きの run が無いときだけ
 * （run の途中で空にすると、次のステージ・やり直しで連れていく子がいなくなる）。変わらなければ同じ参照を返す。
 * 修行の顔ぶれは、ここを通さない（その回だけ。M21 の D2）
 */
export function setParty(save: Save, ids: readonly string[], ctx: GameContext): Save {
  if (ids.length > PARTY_SIZE_MAX || new Set(ids).size !== ids.length) return save
  const owned = save.progress.companions.map((c) => c.id)
  if (!ids.every((id) => owned.includes(id) && ctx.index.monsterById.has(id))) return save
  if (ids.length === 0 && save.run !== null) return save
  const now = save.progress.party
  if (now.length === ids.length && now.every((id, i) => id === ids[i])) return save
  return { ...save, progress: { ...save.progress, party: [...ids] } }
}
