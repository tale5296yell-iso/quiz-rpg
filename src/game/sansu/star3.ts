// ★3：半分は 2桁 × 1桁・割り切れるわり算、半分はひらめき型（design.md 5.4）

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'
import type { PuzzleSpec } from './puzzle.ts'
import { generatePuzzleStar3 } from './puzzleGen.ts'
import type { SansuSpec } from './spec.ts'

/** かけられる数（2桁） */
const MULTIPLICAND = { min: 11, max: 99 } as const
/** かける数・わる数（1桁） */
const ONE_DIGIT = { min: 2, max: 9 } as const
/** わり算の答え */
const QUOTIENT = { min: 2, max: 12 } as const

export function generateStar3(rng: RngState): RngResult<SansuSpec | PuzzleSpec> {
  const [kind, r1] = choose(rng, ['mul', 'div', 'puzzle', 'puzzle'] as const)
  if (kind === 'puzzle') return generatePuzzleStar3(r1)
  if (kind === 'mul') {
    const [a, r2] = nextInt(r1, MULTIPLICAND.min, MULTIPLICAND.max)
    const [b, r3] = nextInt(r2, ONE_DIGIT.min, ONE_DIGIT.max)
    return [{ kind, a, b }, r3]
  }
  const [divisor, r2] = nextInt(r1, ONE_DIGIT.min, ONE_DIGIT.max)
  const [quotient, r3] = nextInt(r2, QUOTIENT.min, QUOTIENT.max)
  return [{ kind, a: divisor * quotient, b: divisor }, r3]
}
