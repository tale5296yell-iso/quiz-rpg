// 与ダメージ（design.md 4.4・4.5、M7 の D3）。
// レベルは与ダメージに影響しない（2章の役割分担の原則）。ひっさつ と ひのたま は ため の枠が1つなので重ならない。

import type { Balance } from './balance.ts'
import type { AttackKind, PreparedKind } from './types.ts'

/** 正解したときの攻撃の種類（ため がなければ通常） */
export function attackKindOf(prepared: PreparedKind | null): AttackKind {
  return prepared ?? 'normal'
}

/**
 * 与ダメージ
 * - 通常    ：★ × 弱点倍率
 * - ひっさつ：★ × 弱点倍率 × ひっさつ倍率
 * - ひのたま：plus なら ★ × 弱点倍率 ＋ plus（＋の分は弱点で倍にならない）。
 *             double なら ★ × multiplier（弱点と重ならない）
 */
export function attackDamage(
  params: {
    readonly stars: number
    readonly weakness: boolean
    readonly prepared: PreparedKind | null
  },
  balance: Balance,
): number {
  const { stars, prepared } = params
  const weakness = params.weakness ? balance.weaknessMultiplier : 1
  switch (prepared) {
    case null:
      return stars * weakness
    case 'special':
      return stars * weakness * balance.special.multiplier
    case 'hinotama': {
      const hinotama = balance.spells.hinotama
      switch (hinotama.effect) {
        case 'plus':
          return stars * weakness + hinotama.plus
        case 'double':
          return stars * Math.max(weakness, hinotama.multiplier)
        default:
          return unreachable(hinotama.effect)
      }
    }
    default:
      return unreachable(prepared)
  }
}

function unreachable(value: never): never {
  throw new Error(`想定していない値です: ${String(value)}`)
}
