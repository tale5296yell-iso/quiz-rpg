// 仲間の防御。実際の攻撃と「みとおし」の予告の両方から、同じ保存状態を読んで決める。
import type { BattleState, Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { companionInfo } from './party.ts'
import { ceilByRate } from './rate.ts'
import { modernSkills } from './skillRules.ts'

export type GuardState = {
  /** 受け流しを単体攻撃まで残し、この全体攻撃を全員で受ける */
  readonly skipCover: boolean
  /** 1発ごとの被害。全体攻撃をかばう場合も、切り上げてから足す */
  readonly reduce: (raw: number) => number
  /** 雪の砦で単体攻撃の気絶を防ぐ */
  readonly fort: boolean
}

const unguarded: GuardState = { skipCover: false, reduce: (raw) => raw, fort: false }

export function guardState(
  save: Save,
  battle: BattleState,
  sweep: boolean,
  ctx: GameContext,
  miss = false,
): GuardState {
  // 盾は仲間の技より優先。防いだ量を記録できるよう、軽減前の量のまま返す。
  if (!modernSkills(save) || battle.shield) return unguarded
  const { allyRules } = ctx.balance
  const coverer = battle.cover?.by
  const cover =
    coverer && save.run?.members.some((m) => m.id === coverer && m.hp > 0)
      ? companionInfo(save, coverer, ctx)?.art
      : null
  const skipCover = sweep && cover?.n === '受け流し'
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
  return { skipCover, reduce: (raw) => ceilByRate(raw, 1 - rate), fort }
}
