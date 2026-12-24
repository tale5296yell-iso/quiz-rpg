// 仲間の防御。実際の攻撃と「みとおし」の予告の両方から、同じ保存状態を読んで決める。
import type { BattleState, Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { companionInfo } from './party.ts'
import { ceilByRate } from './rate.ts'
import { modernSkills } from './skillRules.ts'

export type GuardState = {
  /** 波の壁は攻撃対象を変えず、盾で防げなかった攻撃ごとに1回消費する。 */
  readonly waveWall: boolean
  /** 守りの輪は単体攻撃を分け、全体攻撃は各自で受ける。 */
  readonly guardCircle: boolean
  /** 肩代わりをしない（全体攻撃に対する受け流し、または波の壁）。 */
  readonly skipCover: boolean
  /** 1発ごとの被害。全体攻撃をかばう場合も、切り上げてから足す */
  readonly reduce: (raw: number) => number
  /** 雪の砦で単体攻撃の気絶を防ぐ */
  readonly fort: boolean
}

const unguarded: GuardState = {
  waveWall: false,
  guardCircle: false,
  skipCover: false,
  reduce: (raw) => raw,
  fort: false,
}

export function guardState(
  save: Save,
  battle: BattleState,
  sweep: boolean,
  ctx: GameContext,
  miss = false,
): GuardState {
  const { allyRules } = ctx.balance
  const coverer = battle.cover?.by
  const owner =
    coverer && save.run?.members.some((m) => m.id === coverer && m.hp > 0)
      ? companionInfo(save, coverer, ctx)
      : null
  const waveWall = owner?.monster.skill === 'waveWall'
  const guardCircle = owner?.monster.skill === 'guardCircle'
  // 盾は仲間の技より優先。防いだ量を記録できるよう、軽減前の量のまま返す。
  if (battle.shield)
    return waveWall || guardCircle ? { ...unguarded, waveWall, skipCover: true } : unguarded
  if (!modernSkills(save) && !waveWall) return unguarded
  const cover = owner?.art
  const count =
    guardCircle && !sweep ? Math.max(1, save.run?.members.filter((m) => m.hp > 0).length ?? 1) : 1
  const skipCover = guardCircle || waveWall || (sweep && cover?.n === '受け流し')
  let rate = 0
  if (cover?.n === 'かばう') rate = allyRules.coverRate
  if (cover?.n === '受け流し' && !sweep) rate = cover.amt / 100

  let fort = false
  for (const id of battle.skillUsers) {
    const info = companionInfo(save, id, ctx)
    const art = info?.art
    if (art?.n === '雪の砦' && !sweep) fort = true
    if (art?.n === '大きな傘') {
      const percent = sweep ? allyRules.sweepPercent[info?.evolved ? 1 : 0] : art.amt
      rate = Math.max(rate, percent / 100)
    }
  }
  if (miss && battle.prepared) {
    const prepared = companionInfo(save, battle.prepared.by, ctx)?.art
    if (prepared?.n === '星の守り') rate = Math.max(rate, prepared.amt / 100)
  }
  return {
    guardCircle,
    skipCover,
    waveWall,
    reduce: waveWall
      ? () => ctx.balance.party.skills.waveWall.damage
      : (raw) => ceilByRate(raw, 1 - rate, count),
    fort,
  }
}
