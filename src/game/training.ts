// 修行（M21 の D1〜D3）。始められる条件・相手の並び・同じ姿の子の判明の引き継ぎ。純粋関数。
// 相手は金のひな3段（エリアの trainingMonsterIds）。金の はね1まいで、相手 BALANCE.training.battles 匹ぶん。

import type { Save } from '../data/saveSchema.ts'
import type { Area } from '../data/schema.ts'
import type { GameContext } from './context.ts'
import { nextFloat, type RngState } from './random.ts'
import { areaTrainingIds } from './stages.ts'
import type { BestiaryStatus } from './types.ts'

/**
 * 修行を始められない理由（始められるなら null）。修行のカードと札が使う。
 * none：修行のないエリア／boss：まだ ぬしに勝っていない／run：続きがある／feathers：金の はねがない
 */
export type TrainingBlock = 'none' | 'boss' | 'run' | 'feathers'

export function trainingBlock(save: Save, area: Area, ctx: GameContext): TrainingBlock | null {
  const ids = areaTrainingIds(area)
  if (ids.length === 0 || ids.some((id) => !ctx.index.monsterById.has(id))) return 'none'
  if (!save.progress.clearedAreaIds.includes(area.id)) return 'boss'
  if (save.run !== null) return 'run'
  return save.progress.feathers < 1 ? 'feathers' : null
}

/** エリアの、段ごとの出る重み（エリアの並びの順。表より先のエリアは最後の行） */
export function trainingWeights(area: Area, ctx: GameContext): readonly number[] {
  const { formWeights } = ctx.balance.training
  const index = ctx.content.areas.findIndex((a) => a.id === area.id)
  return formWeights[Math.max(0, index)] ?? formWeights.at(-1) ?? []
}

/** 修行の相手の並び（1匹ずつ別々に、段の重みで引く。レアは混ぜない） */
export function pickTrainingIds(rng: RngState, area: Area, ctx: GameContext): [string[], RngState] {
  const ids = areaTrainingIds(area)
  const weights = trainingWeights(area, ctx)
  const total = weights.reduce((sum, w) => sum + w, 0)
  const picked: string[] = []
  let state = rng
  for (let i = 0; i < ctx.balance.training.battles; i += 1) {
    const [roll, next] = nextFloat(state)
    state = next
    let left = roll * total
    const id = ids.find((_, form) => {
      left -= weights[form] ?? 0
      return left < 0
    })
    const chosen = id ?? ids[0]
    if (chosen !== undefined) picked.push(chosen)
  }
  return [picked, state]
}

/**
 * 図鑑の弱点の判明を、同じ姿の修行の子（baseId が同じ。エリアごとに別の ID）から引き継いだ記録（M21 の D1）。
 * 同じ種類の敵に会ったら、最初から弱点が見える決まり（design.md 4.9）のため。修行の子でなければ今の記録のまま
 */
export function inheritedKnowledge(
  save: Save,
  area: Area,
  monsterId: string,
  ctx: GameContext,
): Save['bestiary'][string] | undefined {
  const own = save.bestiary[monsterId]
  const monster = ctx.index.monsterById.get(monsterId)
  if (monster === undefined || !areaTrainingIds(area).includes(monsterId)) return own
  const same = ctx.content.areas
    .flatMap(areaTrainingIds)
    .filter((id) => ctx.index.monsterById.get(id)?.baseId === monster.baseId)
    .flatMap((id) => save.bestiary[id] ?? [])
  if (same.length === 0) return undefined
  const status: BestiaryStatus = same.some((e) => e.status === 'weaknessKnown')
    ? 'weaknessKnown'
    : 'met'
  return {
    status,
    defeated: own?.defeated ?? 0,
    favoriteKnown: own?.favoriteKnown ?? false, // 旧版で記録した得意は他の個体に引き継がない
  }
}
