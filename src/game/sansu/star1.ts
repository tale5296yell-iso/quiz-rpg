// ★1：1桁どうしと、十の位が変わらない19までの足し算・引き算（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 1桁の数の範囲 */
const DIGIT = { min: 1, max: 9 } as const

export function generateStar1(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['add', 'sub', 'add', 'sub', 'tenAdd', 'tenSub'] as const)
  const [x, r2] = nextInt(r1, DIGIT.min, DIGIT.max)
  const [y, r3] = nextInt(r2, DIGIT.min, DIGIT.max)
  // 一の位を小さい方から大きい方に移す（逆なら引き算）。繰り上がり・繰り下がりはない。
  const low = Math.min(x, y) - 1
  const high = Math.max(x, y)
  if (kind === 'tenAdd') return [{ kind: 'add', a: 10 + low, b: high - low }, r3]
  if (kind === 'tenSub') return [{ kind: 'sub', a: 10 + high, b: high - low }, r3]
  if (kind === 'add') return [{ kind, a: x, b: y }, r3]
  return [{ kind, a: Math.max(x, y), b: Math.min(x, y) }, r3]
}
