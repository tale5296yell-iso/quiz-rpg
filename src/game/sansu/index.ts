// さんすうの自動生成（design.md 5.4、M2 の 2.5）。
// 生成した問題も Question の形にそろえる。出題記録（seenIds・recentQuestionIds・stats）には入れない。

import type { Question } from '../../data/schema.ts'
import type { Balance } from '../balance.ts'
import type { RngState } from '../random.ts'
import type { Stars } from '../types.ts'
import { pickWrongValues } from './mistakes.ts'
import { answerOf, formatValue, renderSansu, type SansuSpec } from './spec.ts'
import { generateStar1 } from './star1.ts'
import { generateStar2 } from './star2.ts'
import { generateStar3 } from './star3.ts'
import { generateStar4 } from './star4.ts'
import { generateStar5 } from './star5.ts'

export type { SansuSpec } from './spec.ts'

export type GeneratedSansu = {
  readonly question: Question
  readonly spec: SansuSpec
  readonly next: RngState
}

const GENERATORS = {
  1: generateStar1,
  2: generateStar2,
  3: generateStar3,
  4: generateStar4,
  5: generateStar5,
} as const

/** 生成した問題の ID（本番の問題の ID の形とは重ならない） */
export function generatedQuestionId(stars: Stars): string {
  return `sansu-gen-${stars}`
}

/** 生成した問題か（出題記録に入れない） */
export function isGeneratedQuestionId(id: string): boolean {
  return id.startsWith('sansu-gen-')
}

export function questionFromSpec(
  spec: SansuSpec,
  wrong: readonly [number, number, number],
  stars: Stars,
): Question {
  const { text, explanation } = renderSansu(spec)
  return {
    id: generatedQuestionId(stars),
    genre: 'sansu',
    stars,
    text,
    correct: formatValue(spec, answerOf(spec)),
    wrong: [formatValue(spec, wrong[0]), formatValue(spec, wrong[1]), formatValue(spec, wrong[2])],
    explanation,
  }
}

export function generateSansu(rng: RngState, stars: Stars, balance: Balance): GeneratedSansu {
  const [spec, r1] = GENERATORS[stars](rng)
  const [wrong, r2] = pickWrongValues(r1, spec, balance.sansuMaxRetries)
  return { question: questionFromSpec(spec, wrong, stars), spec, next: r2 }
}
