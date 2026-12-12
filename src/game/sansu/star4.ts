// ★4：ひらめき型が中心。分母のちがう分数のたし算を少し残す（design.md 5.4。
// 2026-12-12 いその決定で、筆算だけの 2桁×2桁・小数×1桁・4桁のひき算は外した）

import type { RngResult, RngState } from '../random.ts'
import { type FractionSpec, generateFraction } from './fraction.ts'
import { choose } from './pick.ts'
import type { PuzzleSpec } from './puzzle.ts'
import { generatePuzzleStar4 } from './puzzleGen.ts'

/** 分数とひらめき型の割合（分数 1 : ひらめき型 5） */
const KINDS = ['fractionAdd', 'puzzle', 'puzzle', 'puzzle', 'puzzle', 'puzzle'] as const

export function generateStar4(rng: RngState): RngResult<FractionSpec | PuzzleSpec> {
  const [kind, r1] = choose(rng, KINDS)
  return kind === 'fractionAdd' ? generateFraction(r1) : generatePuzzleStar4(r1)
}
