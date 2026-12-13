// ★3：半分は くり上がりのある 2桁 × 1桁・商が2桁の わり算、半分はひらめき型（design.md 5.4）。
// 2026-12-13 いその指摘（「6 ÷ 2」が★3で出た）で、★2 の九九と重なる範囲を外した

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { PuzzleSpec } from './puzzle.ts'
import { generatePuzzleStar3 } from './puzzleGen.ts'
import type { SansuSpec } from './spec.ts'

/** かける数・わる数（1桁。×2・÷2 は易しいので外す） */
const ONE_DIGIT = { min: 3, max: 9 } as const
/** かけられる数の十の位 */
const TENS_DIGIT = { min: 1, max: 9 } as const
/** かけられる数の1の位の上限 */
const ONES_DIGIT_MAX = 9
/** 位取りの基数。1の位の積がこれ以上なら、くり上がりがある */
const BASE = 10
/** わり算の答え（2桁。九九の逆にしない。20 以上は筆算が めんどうなだけ） */
const QUOTIENT = { min: 12, max: 19 } as const

/** くり上がりのある 2桁 × 1桁。10・11 の倍数は出さない（桁ごとに引くので作り直しはない） */
function generateMul(rng: RngState): RngResult<SansuSpec> {
  const [b, r1] = nextInt(rng, ONE_DIGIT.min, ONE_DIGIT.max)
  const [ones, r2] = nextInt(r1, Math.ceil(BASE / b), ONES_DIGIT_MAX)
  // 十の位は1の位と同じ数字を除いた8通りから（同じなら 11 の倍数）
  const [t, r3] = nextInt(r2, TENS_DIGIT.min, TENS_DIGIT.max - 1)
  const tens = t >= ones ? t + 1 : t
  return [{ kind: 'mul', a: tens * BASE + ones, b }, r3]
}

export function generateStar3(rng: RngState): RngResult<SansuSpec | PuzzleSpec> {
  const [kind, r1] = choose(rng, ['mul', 'div', 'puzzle', 'puzzle'] as const)
  if (kind === 'puzzle') return generatePuzzleStar3(r1)
  if (kind === 'mul') return generateMul(r1)
  const [divisor, r2] = nextInt(r1, ONE_DIGIT.min, ONE_DIGIT.max)
  const [quotient, r3] = nextInt(r2, QUOTIENT.min, QUOTIENT.max)
  return [{ kind, a: divisor * quotient, b: divisor }, r3]
}
