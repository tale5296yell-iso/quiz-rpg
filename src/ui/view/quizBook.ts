import type { Save } from '../../data/saveSchema.ts'
import type { Question } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { shuffleChoices } from '../../game/questionPicker.ts'
import { seedFromText } from '../../game/random.ts'
import { sansuHistory } from '../../game/sansu/history.ts'
import { type GenreId, PLAYABLE_GENRE_IDS } from '../../game/types.ts'

// 答えの位置を固定せず、冒険の乱数も進めない。
export function reviewChoices(question: Question) {
  return shuffleChoices(seedFromText(question.id), question)[0]
}

export type QuizEntry = {
  readonly question: Question
  readonly shown: number
  readonly correct: number
}

/** 図鑑を開いた人の累計記録だけを参照する。引き直しも含む表示回数から誤答は推定しない。 */
export function quizBook(save: Save, ctx: GameContext) {
  const current = save.run?.battle?.current
  const pending = current?.answered === null ? current.question : null
  const genres = new Map<GenreId, QuizEntry[]>(PLAYABLE_GENRE_IDS.map((g) => [g, []]))
  let total = 0
  for (const question of ctx.content.questions) {
    const stat = save.questions.stats[question.id]
    if (!stat || stat.shown === 0 || question.id === pending?.id) continue
    genres.get(question.genre)?.push({ question, shown: stat.shown, correct: stat.correct })
    total++
  }
  const math = sansuHistory(save, ctx).filter(({ question }) => question.text !== pending?.text)
  genres.set('sansu', math)
  return { genres, total: total + math.length }
}
