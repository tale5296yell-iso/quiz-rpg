// ★5：割合、速さ、2段階の文章題（design.md 5.4）

import { at } from '../array.ts'
import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose, intStep } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 定価（円。100円きざみなので、割引の答えは整数になる） */
const PRICE = { min: 200, max: 2000, step: 100 } as const
/** 割引の割合（%） */
const PERCENTS = [10, 20, 25, 30, 40, 50] as const
/** 時速（km） */
const SPEED = { min: 20, max: 80, step: 10 } as const
/** 時間 */
const HOURS = { min: 2, max: 5 } as const
/** りんご1こ の値段（円） */
const APPLE_PRICE = { min: 60, max: 150, step: 10 } as const
/** 買うこ数 */
const APPLE_COUNT = { min: 2, max: 4 } as const
/** はらうお金（円。合計より大きい、いちばん小さいもの） */
const PAYMENTS = [500, 1000] as const

export function generateStar5(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['discount', 'distance', 'speed', 'change'] as const)
  switch (kind) {
    case 'discount': {
      const [price, r2] = intStep(r1, PRICE.min, PRICE.max, PRICE.step)
      const [percent, r3] = choose(r2, PERCENTS)
      return [{ kind, price, percent }, r3]
    }
    case 'distance':
    case 'speed': {
      const [speed, r2] = intStep(r1, SPEED.min, SPEED.max, SPEED.step)
      const [hours, r3] = nextInt(r2, HOURS.min, HOURS.max)
      if (kind === 'distance') return [{ kind, speed, hours }, r3]
      return [{ kind, distance: speed * hours, hours }, r3]
    }
    case 'change': {
      const [price, r2] = intStep(r1, APPLE_PRICE.min, APPLE_PRICE.max, APPLE_PRICE.step)
      const [count, r3] = nextInt(r2, APPLE_COUNT.min, APPLE_COUNT.max)
      const total = price * count
      const paid = PAYMENTS.find((p) => p > total) ?? at(PAYMENTS, PAYMENTS.length - 1)
      return [{ kind, price, count, paid }, r3]
    }
  }
}
