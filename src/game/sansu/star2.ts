// ★2：2桁の足し算・引き算、九九（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 2桁の数の範囲 */
const TWO_DIGITS = { min: 10, max: 99 } as const
/** 九九の段（1の段は★1相当なので除く） */
const KUKU = { min: 2, max: 9 } as const

export function generateStar2(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['add', 'sub', 'mul'] as const)
  if (kind === 'mul') {
    const [a, r2] = nextInt(r1, KUKU.min, KUKU.max)
    const [b, r3] = nextInt(r2, KUKU.min, KUKU.max)
    return [{ kind, a, b }, r3]
  }
  const [x, r2] = nextInt(r1, TWO_DIGITS.min, TWO_DIGITS.max)
  const [y, r3] = nextInt(r2, TWO_DIGITS.min, TWO_DIGITS.max)
  if (kind === 'add') return [{ kind, a: x, b: y }, r3]
  return [{ kind, a: Math.max(x, y), b: Math.min(x, y) }, r3]
}
