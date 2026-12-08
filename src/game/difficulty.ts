// 難易度の重みで★を抽選する（design.md 4.2）。

import { at } from './array.ts'
import type { Balance } from './balance.ts'
import { pickWeighted, type RngResult, type RngState } from './random.ts'
import { type Difficulty, STARS, type Stars } from './types.ts'

export function rollStars(
  rng: RngState,
  difficulty: Difficulty,
  balance: Balance,
): RngResult<Stars> {
  const [index, next] = pickWeighted(rng, balance.difficultyWeights[difficulty])
  return [at(STARS, index), next]
}
