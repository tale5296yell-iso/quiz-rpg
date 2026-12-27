// 仲間の攻撃倍率。戦闘と同じ整数の百分率から必ず小数2桁まで見せる。
import type { Balance } from '../../game/balance.ts'
import { attackPercent } from '../../game/damage.ts'

export function rateText(percent: number): string {
  return (percent / 100).toFixed(2)
}

export function levelAttackRate(level: number, balance: Balance): string {
  // 古い記録のレベルアップのイベントは上限を持たない。今の表の範囲で表示する。
  return rateText(attackPercent(Math.min(level, balance.party.attackPercents.length), balance))
}

export type AttackRise = { readonly was: string; readonly rate: string }

/** 笛でもレベルが上がり、戦闘だけの伸びを一続きにできない場合は区間を分ける。 */
export type BattleAttackRise = AttackRise & { readonly previous?: readonly AttackRise[] }

export function appendBattleRise(
  before: BattleAttackRise | undefined,
  next: AttackRise,
): BattleAttackRise {
  if (!before) return next
  if (before.rate === next.was) return { ...before, rate: next.rate }
  return { ...next, previous: [...(before.previous ?? []), { was: before.was, rate: before.rate }] }
}

/** 一度に複数レベル上がったときも、最初と最後だけを比べる。 */
export function attackRise(from: number, to: number, balance: Balance): AttackRise {
  return { was: levelAttackRate(from, balance), rate: levelAttackRate(to, balance) }
}
