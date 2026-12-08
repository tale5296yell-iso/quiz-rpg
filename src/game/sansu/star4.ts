// ★4：3桁の計算、長方形の面積、かんたんな小数（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { SansuSpec } from './spec.ts'

/** 3桁の数の範囲 */
const THREE_DIGITS = { min: 100, max: 999 } as const
/** 長方形の辺（cm） */
const SIDE = { min: 3, max: 20 } as const
/** 小数（10倍した整数。0.1〜9.9） */
const DECIMAL_TENTHS = { min: 1, max: 99 } as const

export function generateStar4(rng: RngState): RngResult<SansuSpec> {
  const [kind, r1] = choose(rng, ['add', 'sub', 'area', 'decimalAdd', 'decimalSub'] as const)
  if (kind === 'area') {
    const [width, r2] = nextInt(r1, SIDE.min, SIDE.max)
    const [height, r3] = nextInt(r2, SIDE.min, SIDE.max)
    return [{ kind, width, height }, r3]
  }
  const range = kind === 'add' || kind === 'sub' ? THREE_DIGITS : DECIMAL_TENTHS
  const [x, r2] = nextInt(r1, range.min, range.max)
  const [y, r3] = nextInt(r2, range.min, range.max)
  if (kind === 'add' || kind === 'decimalAdd') return [{ kind, a: x, b: y }, r3]
  return [{ kind, a: Math.max(x, y), b: Math.min(x, y) }, r3]
}
