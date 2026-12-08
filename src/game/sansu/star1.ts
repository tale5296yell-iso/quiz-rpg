// ★1：1桁どうしの足し算・引き算（答えは0以上）（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 1桁の数の範囲 */
const DIGIT = { min: 1, max: 9 } as const

export function generateStar1(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['add', 'sub'] as const)
  const [x, r2] = nextInt(r1, DIGIT.min, DIGIT.max)
  const [y, r3] = nextInt(r2, DIGIT.min, DIGIT.max)
  if (kind === 'add') return [{ kind, a: x, b: y }, r3]
  return [{ kind, a: Math.max(x, y), b: Math.min(x, y) }, r3]
}
