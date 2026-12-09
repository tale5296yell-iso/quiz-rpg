// ★4：2桁×2桁、小数×整数、分母のちがう分数のたし算、4桁のひき算（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { type FractionSpec, generateFraction } from './fraction.ts'
import { choose } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 2桁の数（10の倍数は除く。下で選び直す） */
const TWO_DIGITS = { min: 11, max: 99 } as const
/** 4桁の数 */
const FOUR_DIGITS = { min: 1000, max: 9999 } as const
/** 4桁のひき算の差の最小 */
const MIN_DIFFERENCE = 100
/** 小数（10倍した整数。1.1〜9.9） */
const DECIMAL_TENTHS = { min: 11, max: 99 } as const
/** 小数にかける数 */
const MULTIPLIER = { min: 3, max: 9 } as const
/** 位の基数 */
const BASE = 10

/** min〜max で、10の倍数でない数（1の位が0だと、かんたんすぎる） */
export function notMultipleOfTen(rng: RngState, min: number, max: number): RngResult<number> {
  const [x, next] = nextInt(rng, min, max)
  return [x % BASE === 0 ? x + 1 : x, next]
}

export function generateStar4(rng: RngState): RngResult<SansuSpec | FractionSpec> {
  const [kind, r1] = choose(rng, ['mulLarge', 'decimalMul', 'fractionAdd', 'subLarge'] as const)
  switch (kind) {
    case 'mulLarge': {
      const [a, r2] = notMultipleOfTen(r1, TWO_DIGITS.min, TWO_DIGITS.max - 1)
      const [b, r3] = notMultipleOfTen(r2, TWO_DIGITS.min, TWO_DIGITS.max - 1)
      return [{ kind, a, b }, r3]
    }
    case 'decimalMul': {
      const [a, r2] = notMultipleOfTen(r1, DECIMAL_TENTHS.min, DECIMAL_TENTHS.max - 1)
      const [b, r3] = nextInt(r2, MULTIPLIER.min, MULTIPLIER.max)
      return [{ kind, a, b }, r3]
    }
    case 'fractionAdd':
      return generateFraction(r1)
    case 'subLarge': {
      const [a, r2] = nextInt(r1, FOUR_DIGITS.min + MIN_DIFFERENCE, FOUR_DIGITS.max)
      const [b, r3] = nextInt(r2, FOUR_DIGITS.min, a - MIN_DIFFERENCE)
      return [{ kind, a, b }, r3]
    }
  }
}
