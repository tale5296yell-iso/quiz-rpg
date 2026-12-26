// さんすうの図鑑。保存するのは再生成用の ID と回答回数だけ。
// stats の文字列キーは挿入順で保存されるので、答えた式を末尾に移し、古いものから外す。
import type { Save } from '../../data/saveSchema.ts'
import type { Question } from '../../data/schema.ts'
import type { GameContext } from '../context.ts'
import { seedFromText, seedRng } from '../random.ts'
import { STARS } from '../types.ts'
import { generateSansu, isGeneratedQuestionId } from './index.ts'

export const SANSU_HISTORY_LIMIT = 200

/** 旧版の★だけの ID、壊れた ID、同じシードで別の問題ができる ID は使わない。 */
function restore(id: string, ctx: GameContext): Question | null {
  const match = /^sansu-gen-([1-5])-(\d{1,10})-\d{1,10}$/.exec(id)
  if (!match) return null
  const stars = STARS.find((s) => s === Number(match[1]))
  const seed = Number(match[2])
  if (stars === undefined || seed !== seedRng(seed)) return null
  const { question } = generateSansu(seed, stars, ctx.balance)
  return question.id === id ? question : null
}

export function recordSansuAnswer(
  questions: Save['questions'],
  question: Question,
  correct: boolean,
  ctx: GameContext,
): Save['questions'] {
  const original = restore(question.id, ctx)
  if (original?.text !== question.text || original.correct !== question.correct) return questions

  const stats = { ...questions.stats }
  const ids = Object.keys(stats).filter(isGeneratedQuestionId)
  // 同じ式でもシードや誤答候補は異なる。照合値だけで同一と決めず、再生成した本文を比較する。
  const suffix = `-${seedFromText(question.text)}`
  const previous = ids.find((id) => id.endsWith(suffix) && restore(id, ctx)?.text === question.text)
  const stat = previous === undefined ? undefined : stats[previous]
  if (previous !== undefined) delete stats[previous]
  const others = ids.filter((id) => id !== previous)
  for (const id of others.slice(0, Math.max(0, others.length + 1 - SANSU_HISTORY_LIMIT))) {
    delete stats[id]
  }
  stats[question.id] = {
    shown: (stat?.shown ?? 0) + 1,
    correct: (stat?.correct ?? 0) + Number(correct),
  }
  return { ...questions, stats }
}

/** 最近答えた式から順に、ゲーム側で作り直した問題を返す。 */
export function sansuHistory(
  save: Save,
  ctx: GameContext,
): { question: Question; shown: number; correct: number }[] {
  const stats = save.questions.stats
  return Object.keys(stats)
    .filter(isGeneratedQuestionId)
    .slice(-SANSU_HISTORY_LIMIT)
    .reverse()
    .flatMap((id) => {
      const stat = stats[id]
      if (!stat?.shown) return []
      const question = restore(id, ctx)
      return question ? [{ question, shown: stat.shown, correct: stat.correct }] : []
    })
}
