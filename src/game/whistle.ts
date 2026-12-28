// 呼び笛（M20 の D3・D4・D7）。来る子の決め方・ぬしの天井・1回目の笛・ダブりと仲よし★。純粋関数。
// 笛の結果（かけらを引く・来た子を足す／ダブりの経験値・天井）は1つの状態の変化にし、吹いた時点で保存する。
// 演出は画面が whistleBlown のイベントを見せるだけ（途中で閉じても来た子は残る）。

import type { GameEvent, Save } from '../data/saveSchema.ts'
import type { Area } from '../data/schema.ts'
import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { addCompanionExp, duplicateExp, isMaxLevel } from './growth.ts'
import { averageLevel, bondOf } from './party.ts'
import { levelFromExp } from './progression.ts'
import { nextFloat, pickWeighted, type RngState } from './random.ts'
import { areaRareIds, areaZakoIds, isRareMonster, isStageClearScene } from './stages.ts'
import { PARTY_SIZE_MAX, type WhistleKind } from './types.ts'

/** 笛の候補：そのエリアで倒したことのあるザコ・レア（ぬしは大当たりで別に引く） */
export function whistleCandidates(save: Save, area: Area, ctx: GameContext): string[] {
  return [...areaZakoIds(area), ...areaRareIds(area)].filter(
    (id) => ctx.index.monsterById.has(id) && (save.bestiary[id]?.defeated ?? 0) > 0,
  )
}

/** そのエリアのぬしに勝ったか（ぬしが笛で来るのは、その後だけ） */
export function bossBeaten(save: Save, area: Area): boolean {
  return save.progress.clearedAreaIds.includes(area.id)
}

/** 1回目の笛を出すエリア（知恵比べのエリア＝森） */
export function firstWhistleArea(ctx: GameContext): Area | undefined {
  return ctx.content.areas.find((a) => a.tutorialMonsterId !== undefined)
}

/**
 * 1回目の笛（母の窓）を出せるか（M20 の D7・P6）。笛をまだもらっていない・知恵比べ済み・
 * 森のステージ1をクリアしている・「run がない か ステージクリアの場面」
 */
export function firstWhistleReady(save: Save, ctx: GameContext): boolean {
  if (save.progress.whistle.given || !save.tutorial.firstBattleDone) return false
  const area = firstWhistleArea(ctx)
  if (area === undefined) return false
  const cleared =
    (save.progress.reachedStage[area.id] ?? 0) >= 1 ||
    save.progress.clearedAreaIds.includes(area.id)
  if (!cleared) return false
  // 来る子がいないときは出さない（閉じるボタンのない窓が出続けないように。M20 の実装レビュー）。
  // まだ仲間でない子がいなければ rollWhistle が全員から選ぶので、候補が1匹でもいればよい
  if (whistleCandidates(save, area, ctx).length === 0) return false
  const run = save.run
  if (run === null) return true
  const runArea = ctx.index.areaById.get(run.areaId)
  return runArea !== undefined && isStageClearScene(save, runArea)
}

/** 笛を吹けない理由（吹けるなら null）。ステージ一覧のボタンが使う（M20 の D3） */
export type WhistleBlock = 'notGiven' | 'noCandidate' | 'shards'

export function whistleBlock(save: Save, area: Area, ctx: GameContext): WhistleBlock | null {
  if (!save.progress.whistle.given) return 'notGiven'
  if (whistleCandidates(save, area, ctx).length === 0) return 'noCandidate'
  if (save.progress.shards < ctx.balance.whistle.cost) return 'shards'
  return null
}

/** 笛を吹く直前の編成で決める。控えや新しく来る子は平均に含めない。 */
export function whistleLevelFloor(save: Save, ctx: GameContext): number {
  return averageLevel(save, save.progress.party, ctx.balance) ?? 1
}

/** 新しい子に保証するエリア別の最低 Lv（そのエリアの入口の Lv。エリアの並びより先は最後の値） */
export function joinLevel(area: Area, ctx: GameContext, kind: WhistleKind = 'zako'): number {
  const { joinLevels } = ctx.balance.whistle
  // ぬしは、そのぬしに勝った後にだけ来るので、次のエリアの入口の Lv（倒したころの Lv）で来る
  // （M20 の実装レビューの必須、いその決定 2026-12-11。最後のエリアは表の最後の値）
  const index = ctx.content.areas.findIndex((a) => a.id === area.id) + (kind === 'boss' ? 1 : 0)
  const level = joinLevels[Math.max(0, index)] ?? joinLevels.at(-1) ?? 1
  return Math.min(Math.max(1, level), ctx.balance.expTable.length)
}

type WhistleOdd = {
  readonly id: string
  readonly kind: WhistleKind
  readonly probability: number
}

/** 笛を吹く前の表示と実際の抽選で共用する、ぬしを含めた1匹ごとの確率（0〜1） */
export function whistleOdds(
  save: Save,
  area: Area,
  ctx: GameContext,
  onlyNew = false,
): WhistleOdd[] {
  const all = whistleCandidates(save, area, ctx)
  if (all.length === 0) return []

  const { bossChance, pityLimit, zakoWeight, rareWeight, visitWeights, newRareCapMultiplier } =
    ctx.balance.whistle
  const odds: WhistleOdd[] = []
  let remaining = 1
  if (!onlyNew && bossBeaten(save, area) && ctx.index.monsterById.has(area.bossId)) {
    const pity = save.progress.whistle.pity[area.id] ?? 0
    if (pity >= pityLimit) return [{ id: area.bossId, kind: 'boss', probability: 1 }]
    odds.push({ id: area.bossId, kind: 'boss', probability: bossChance })
    remaining -= bossChance
  }

  // 1回目の笛は未加入の子だけ（いなければ全員）。来た回数による補正もかけない。
  const visits = new Map(save.progress.companions.map((c) => [c.id, c.visits]))
  const fresh = onlyNew ? all.filter((id) => !visits.has(id)) : []
  const pool = fresh.length > 0 ? fresh : all
  const multiplier = (id: string) =>
    onlyNew ? 1 : (visitWeights[visits.get(id) ?? 0] ?? visitWeights.at(-1) ?? 1)
  const rare = pool.find((id) => isRareMonster(area, id))
  const zako = pool
    .filter((id) => id !== rare)
    .map((id) => ({ id, weight: zakoWeight * multiplier(id) }))
  const zakoTotal = zako.reduce((sum, z) => sum + z.weight, 0)

  // ぬしが来なかった場合のレアの確率。上限は来た回数で補正する前の確率を基準にする。
  let rareChance = 0
  if (rare !== undefined) {
    const weight = rareWeight * multiplier(rare)
    const baseChance = rareWeight / (zakoWeight * zako.length + rareWeight)
    const cap = baseChance * (visits.has(rare) ? 1 : newRareCapMultiplier)
    rareChance = Math.min(weight / (zakoTotal + weight), cap)
  }
  // 残りをザコの重みで分ける。レアしかいないときはこのループを通らない。
  for (const { id, weight } of zako) {
    odds.push({
      id,
      kind: 'zako',
      probability: (remaining * (1 - rareChance) * weight) / zakoTotal,
    })
  }
  if (rare !== undefined) odds.push({ id: rare, kind: 'rare', probability: remaining * rareChance })
  return odds
}

/** 天井では乱数を使わず、それ以外はぬしを先に引き、外れたら残りから1匹選ぶ。 */
export function rollWhistle(
  rng: RngState,
  save: Save,
  area: Area,
  ctx: GameContext,
  onlyNew: boolean,
): { readonly id: string; readonly kind: WhistleKind; readonly rng: RngState } | null {
  const odds = whistleOdds(save, area, ctx, onlyNew)
  if (odds.length === 0) return null
  const boss = odds.find((o) => o.kind === 'boss')
  let r = rng
  if (boss !== undefined) {
    if (boss.probability === 1) return { id: boss.id, kind: 'boss', rng }
    const [roll, next] = nextFloat(r)
    r = next
    if (roll < boss.probability) return { id: boss.id, kind: 'boss', rng: r }
  }
  const rest = odds.filter((o) => o.kind !== 'boss')
  const [index, next] = pickWeighted(
    r,
    rest.map((o) => o.probability),
  )
  const { id, kind } = at(rest, index)
  return { id, kind, rng: next }
}

/**
 * 来た子を仲間に入れる（新しい子は編成の平均とエリアの基準の高い方・来た回数1・顔ぶれに空きがあれば入れる。ダブりは経験値か かけら と来た回数 ＋1）。
 * 天井：ぬしに勝った後の笛なら、ぬしが来たら 0、来なければ ＋1（1回目の笛は動かさない）
 */
export function arrive(
  save: Save,
  area: Area,
  id: string,
  kind: WhistleKind,
  first: boolean,
  ctx: GameContext,
): { readonly save: Save; readonly event: Extract<GameEvent, { type: 'whistleBlown' }> } {
  const { balance } = ctx
  const pity = save.progress.whistle.pity
  const nextPity =
    first || !bossBeaten(save, area)
      ? pity
      : { ...pity, [area.id]: kind === 'boss' ? 0 : (pity[area.id] ?? 0) + 1 }
  const withPity: Save = {
    ...save,
    progress: { ...save.progress, whistle: { given: true, pity: nextPity } },
  }
  const existing = save.progress.companions.find((c) => c.id === id)
  const floor = whistleLevelFloor(save, ctx)
  if (existing === undefined) {
    const level = Math.max(floor, joinLevel(area, ctx, kind))
    const exp = balance.expTable[level - 1] ?? 0
    const party =
      (first || !save.run) && save.progress.party.length < PARTY_SIZE_MAX
        ? [...save.progress.party, id]
        : save.progress.party
    return {
      save: {
        ...withPity,
        progress: {
          ...withPity.progress,
          companions: [...withPity.progress.companions, { id, exp, visits: 1 }],
          party,
        },
      },
      event: {
        type: 'whistleBlown',
        areaId: area.id,
        companionId: id,
        kind,
        first,
        isNew: true,
        expGained: 0,
        shardsGained: 0,
        levelFrom: level,
        levelTo: level,
        bondFrom: 1,
        bondTo: 1,
      },
    }
  }
  // ダブり：来た回数 ＋1。上限の子は かけら、ほかは経験値。★3 の後なら かけらも
  const bondFrom = bondOf(existing.visits, balance)
  const visits = existing.visits + 1
  const bondTo = bondOf(visits, balance)
  // 先に平均まで追いつかせる。育てた分は減らさず、重複のボーナスはその後に判定する。
  const baseExp = Math.max(existing.exp, balance.expTable[floor - 1] ?? 0)
  const atMax = isMaxLevel(baseExp, balance)
  const exp = atMax ? 0 : duplicateExp(area, ctx)
  const shards =
    (atMax ? balance.growth.maxLevelDuplicateShards : 0) +
    (bondFrom >= 3 ? balance.bond.star3DuplicateShards : 0)
  const counted: Save = {
    ...withPity,
    progress: {
      ...withPity.progress,
      shards: withPity.progress.shards + shards,
      companions: withPity.progress.companions.map((c) =>
        c.id === id ? { ...c, visits, exp: baseExp } : c,
      ),
    },
  }
  const grown = addCompanionExp(counted, id, exp, balance)
  return {
    save: grown.save,
    event: {
      type: 'whistleBlown',
      areaId: area.id,
      companionId: id,
      kind,
      first,
      isNew: false,
      expGained: exp,
      shardsGained: shards,
      levelFrom: levelFromExp(existing.exp, balance),
      levelTo: grown.levelTo,
      bondFrom,
      bondTo,
    },
  }
}
