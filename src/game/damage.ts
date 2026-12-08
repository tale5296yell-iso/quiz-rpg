// 与ダメージ、コンボの倍率、先制必殺技、コンボの予告（design.md 4.4・4.5、M2 の D7）。
// レベルは与ダメージに影響しない（2章の役割分担の原則）。

import type { Balance } from './balance.ts'

export type AttackKind = 'normal' | 'special' | 'super'

export type AttackPlan = {
  readonly kind: AttackKind
  /** 先制必殺技で必殺技になったか（コンボだけでも必殺技・超必殺技になる場合は false） */
  readonly opening: boolean
}

/**
 * 正解したときの攻撃の種類。comboAfter は正解で +1 した後のコンボ。
 * - コンボが superAt ちょうどなら超必殺技（コンボ10の1回だけ。先制必殺技より優先）
 * - コンボが specialEvery の倍数なら必殺技（10 を超えても 12・15…）
 * - 先制必殺技が残っていれば、少なくとも必殺技
 */
export function planAttack(
  comboAfter: number,
  openingSpecialPending: boolean,
  balance: Balance,
): AttackPlan {
  const { superAt, specialEvery } = balance.combo
  if (comboAfter === superAt) return { kind: 'super', opening: false }
  if (comboAfter > 0 && comboAfter % specialEvery === 0) return { kind: 'special', opening: false }
  if (openingSpecialPending) return { kind: 'special', opening: true }
  return { kind: 'normal', opening: false }
}

export function comboMultiplier(kind: AttackKind, balance: Balance): number {
  if (kind === 'super') return balance.combo.superMultiplier
  if (kind === 'special') return balance.combo.specialMultiplier
  return 1
}

/** 与ダメージ = 問題の★ × 弱点倍率 × コンボ倍率（倍率はかけ算で重なる） */
export function attackDamage(
  params: { readonly stars: number; readonly weakness: boolean; readonly kind: AttackKind },
  balance: Balance,
): number {
  const weakness = params.weakness ? balance.weaknessMultiplier : 1
  return params.stars * weakness * comboMultiplier(params.kind, balance)
}

export type ComboHint = {
  /** 次の正解が必殺技か超必殺技になる */
  readonly nextSpecial: boolean
  /**
   * 超必殺技まで、あと何回の正解か。超必殺技まで specialEvery 回以内のときだけ値を持つ
   * （superAt 10・specialEvery 3 なら、コンボ7〜9。design.md 4.5）
   */
  readonly toSuper: number | null
}

/** コンボの予告（文言は画面が決める） */
export function comboHint(
  combo: number,
  openingSpecialPending: boolean,
  balance: Balance,
): ComboHint {
  const next = planAttack(combo + 1, openingSpecialPending, balance)
  const remaining = balance.combo.superAt - combo
  return {
    nextSpecial: next.kind !== 'normal',
    toSuper: remaining >= 1 && remaining <= balance.combo.specialEvery ? remaining : null,
  }
}
