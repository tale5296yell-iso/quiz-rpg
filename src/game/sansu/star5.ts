// ★5：2回の割引、速さの単位の直し、平均、3桁×2桁（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose, intStep } from './pick.ts'
import type { SansuSpec } from './spec.ts'
import { notMultipleOfTen } from './star4.ts'

/** 定価（円。100円きざみ。割合が10%きざみなので、2回引いても整数になる） */
const PRICE = { min: 1000, max: 5000, step: 100 } as const
/** 割引の割合（%） */
const PERCENTS = [10, 20, 30] as const
/** 秒速（m）。5の倍数なら時速（km）が整数になる */
const MPS = { min: 5, max: 40, step: 5 } as const
/** 時速 = 秒速 × 3.6 を、整数で計算するための分子と分母 */
const KMH_PER_MPS = { num: 18, den: 5 } as const
/** 平均の値の範囲 */
const AVERAGE = { min: 40, max: 90 } as const
/** 平均からのずれ */
const SPREAD = 12
/** 平均をとる数の個数 */
const COUNT = 4
/** 3桁・2桁の数 */
const THREE_DIGITS = { min: 101, max: 998 } as const
const TWO_DIGITS = { min: 11, max: 98 } as const

export function generateStar5(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['discountTwice', 'kmhToMps', 'average', 'mulLarge'] as const)
  switch (kind) {
    case 'discountTwice': {
      const [price, r2] = intStep(r1, PRICE.min, PRICE.max, PRICE.step)
      const [p1, r3] = choose(r2, PERCENTS)
      const [p2, r4] = choose(r3, PERCENTS)
      return [{ kind, price, p1, p2 }, r4]
    }
    case 'kmhToMps': {
      const [mps, r2] = intStep(r1, MPS.min, MPS.max, MPS.step)
      return [{ kind, kmh: (mps * KMH_PER_MPS.num) / KMH_PER_MPS.den }, r2]
    }
    case 'average': {
      const [avg, r2] = nextInt(r1, AVERAGE.min, AVERAGE.max)
      let state = r2
      const values: number[] = []
      for (let i = 0; i < COUNT - 1; i++) {
        const [d, next] = nextInt(state, -SPREAD, SPREAD)
        state = next
        values.push(avg + d)
      }
      // 4つ目で合計を平均 × 4 にそろえる（答えが整数になる）
      values.push(avg * COUNT - values.reduce((s, v) => s + v, 0))
      return [{ kind, values }, state]
    }
    case 'mulLarge': {
      const [a, r2] = notMultipleOfTen(r1, THREE_DIGITS.min, THREE_DIGITS.max)
      const [b, r3] = notMultipleOfTen(r2, TWO_DIGITS.min, TWO_DIGITS.max)
      return [{ kind, a, b }, r3]
    }
  }
}
