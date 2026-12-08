import { describe, expect, it } from 'vitest'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { rollStars } from './difficulty.ts'
import { seedRng } from './random.ts'
import { DIFFICULTIES } from './types.ts'

describe('rollStars（design.md 4.2）', () => {
  it.each(DIFFICULTIES)('%s：10万回で、各★の割合が重みの ±1%', (difficulty) => {
    const n = 100_000
    const counts = [0, 0, 0, 0, 0]
    let rng = seedRng(42)
    for (let i = 0; i < n; i++) {
      const [stars, next] = rollStars(rng, difficulty, BALANCE)
      counts[stars - 1] = at(counts, stars - 1) + 1
      rng = next
    }
    const weights = BALANCE.difficultyWeights[difficulty]
    counts.forEach((count, i) => {
      expect(Math.abs((count / n) * 100 - at(weights, i))).toBeLessThan(1)
    })
  })
})
