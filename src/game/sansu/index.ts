// さんすうの自動生成（design.md 5.4、M2 の 2.5）。
// 生成した問題も Question の形にそろえる。既出判定には使わず、回答時だけ図鑑に記録する。

import type { Question } from '../../data/schema.ts'
import type { Balance } from '../balance.ts'
import { type RngState, seedFromText } from '../random.ts'
import type { Stars } from '../types.ts'
import {
  type FractionSpec,
  formatFraction,
  fractionAnswer,
  pickWrongFractions,
  renderFraction,
} from './fraction.ts'
import { pickWrongValues } from './mistakes.ts'
import {
  formatPuzzleValue,
  isPuzzleSpec,
  type PuzzleSpec,
  pickWrongPuzzle,
  puzzleAnswer,
  renderPuzzle,
} from './puzzle.ts'
import { answerOf, formatValue, renderSansu, type SansuSpec } from './spec.ts'
import { generateStar1 } from './star1.ts'
import { generateStar2 } from './star2.ts'
import { generateStar3 } from './star3.ts'
import { generateStar4 } from './star4.ts'
import { generateStar5 } from './star5.ts'

export type { FractionSpec } from './fraction.ts'
export type { PuzzleSpec } from './puzzle.ts'
export type { SansuSpec } from './spec.ts'

/** 生成器が作る問題の構造（整数・小数の問題、分数の問題、ひらめき型の問題） */
export type AnySansuSpec = SansuSpec | FractionSpec | PuzzleSpec

export type GeneratedSansu = {
  readonly question: Question
  readonly spec: AnySansuSpec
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

/** 生成した問題か（旧版の ID も含む） */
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

function questionFromFraction(
  spec: FractionSpec,
  wrong: readonly [string, string, string],
  stars: Stars,
): Question {
  const { text, explanation } = renderFraction(spec)
  return {
    id: generatedQuestionId(stars),
    genre: 'sansu',
    stars,
    text,
    correct: formatFraction(fractionAnswer(spec)),
    wrong: [wrong[0], wrong[1], wrong[2]],
    explanation,
  }
}

function questionFromPuzzle(
  spec: PuzzleSpec,
  wrong: readonly [string, string, string],
  stars: Stars,
): Question {
  const { text, explanation } = renderPuzzle(spec)
  return {
    id: generatedQuestionId(stars),
    genre: 'sansu',
    stars,
    text,
    correct: formatPuzzleValue(spec, puzzleAnswer(spec)),
    wrong: [wrong[0], wrong[1], wrong[2]],
    explanation,
  }
}

export function generateSansu(rng: RngState, stars: Stars, balance: Balance): GeneratedSansu {
  const result = generate(rng, stars, balance)
  const { question } = result
  // 出題中に中断しても、回答時に同じ問題を再現できるようにする。
  // 生成器が変わったときに別の式を表示しないよう、問題文の照合値も残す。
  const id = `${question.id}-${rng}-${seedFromText(question.text)}`
  return { ...result, question: { ...question, id } }
}

function generate(rng: RngState, stars: Stars, balance: Balance): GeneratedSansu {
  const [spec, r1] = GENERATORS[stars](rng)
  if (spec.kind === 'fractionAdd') {
    const [wrong, r2] = pickWrongFractions(r1, spec)
    return { question: questionFromFraction(spec, wrong, stars), spec, next: r2 }
  }
  if (isPuzzleSpec(spec)) {
    const [wrong, r2] = pickWrongPuzzle(r1, spec, balance.sansuMaxRetries)
    return { question: questionFromPuzzle(spec, wrong, stars), spec, next: r2 }
  }
  const [wrong, r2] = pickWrongValues(r1, spec, balance.sansuMaxRetries)
  return { question: questionFromSpec(spec, wrong, stars), spec, next: r2 }
}
