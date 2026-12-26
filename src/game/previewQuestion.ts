import type { Question } from '../data/schema.ts'

/** 今回の開発版でだけ使う仮番号。算数の生成IDや正式な問題の欠番とは区別する。 */
export function isPreviewQuestion(question: Question | undefined) {
  if (!question || question.genre === 'sansu') return false
  const number = Number(question.id.split('-').at(-1))
  return number >= 10801 && number <= 10880 && question.id === `${question.genre}-${number}`
}
