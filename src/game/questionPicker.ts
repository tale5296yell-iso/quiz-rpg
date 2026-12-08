// 出題（design.md 4.3・8.7、M2 の 2.6・D6）。
// ジャンルの候補、★の先出し、★の決め方、問題を選ぶ手順 (1)〜(4)、選択肢のシャッフル、出題記録の更新。

import type { GenreOption, SaveV1 } from '../data/saveSchema.ts'
import type { Question } from '../data/schema.ts'
import { at } from './array.ts'
import type { Balance } from './balance.ts'
import { type GameContext, genreStarsKey, isGeneratedGenre } from './context.ts'
import { rollStars } from './difficulty.ts'
import { nextInt, type RngResult, type RngState, sample, shuffle } from './random.ts'
import { generateSansu, isGeneratedQuestionId } from './sansu/index.ts'
import { type Difficulty, type GenreId, STARS, type Stars } from './types.ts'

/** チュートリアル戦で、★を固定するための情報（D6） */
export type TutorialStars = {
  /** 敵の弱点のジャンル */
  readonly weakness: GenreId
  /** この戦闘で、まだ1問も出していない */
  readonly firstQuestion: boolean
  /** この戦闘で、弱点に正解した */
  readonly weaknessHit: boolean
}

/**
 * ★を決める。チュートリアル戦では、1問目と、弱点に初めて正解するまでの弱点のジャンルを
 * firstQuestionStars に固定する。それ以外は難易度の重みで抽選する。
 */
export function decideStars(
  rng: RngState,
  genre: GenreId,
  difficulty: Difficulty,
  tutorial: TutorialStars | null,
  balance: Balance,
): RngResult<Stars> {
  if (
    tutorial !== null &&
    (tutorial.firstQuestion || (genre === tutorial.weakness && !tutorial.weaknessHit))
  ) {
    return [balance.tutorial.firstQuestionStars, rng]
  }
  return rollStars(rng, difficulty, balance)
}

/**
 * ジャンルの候補。問題が1問以上あるジャンルから、重複なしで一様に選ぶ（出せるジャンルが少なければ全部）。
 * チュートリアル戦では、弱点のジャンル（問題があれば）を必ず入れる。
 * ★の先出しなら、候補ごとに★も決める。
 */
export function makeGenreOptions(
  rng: RngState,
  difficulty: Difficulty,
  tutorial: TutorialStars | null,
  ctx: GameContext,
): RngResult<GenreOption[]> {
  const available = ctx.index.availableGenres
  const count = Math.min(ctx.balance.genreChoicesPerTurn, available.length)
  let state = rng
  let genres: GenreId[]
  if (tutorial !== null && available.includes(tutorial.weakness)) {
    const others = available.filter((g) => g !== tutorial.weakness)
    const [picked, r1] = sample(state, others, count - 1)
    const [ordered, r2] = shuffle(r1, [tutorial.weakness, ...picked])
    genres = ordered
    state = r2
  } else {
    const [picked, r1] = sample(state, available, count)
    genres = picked
    state = r1
  }
  if (!ctx.balance.starPreview) {
    return [genres.map((genre) => ({ genre })), state]
  }
  const options: GenreOption[] = []
  for (const genre of genres) {
    const [stars, next] = decideStars(state, genre, difficulty, tutorial, ctx.balance)
    state = next
    options.push({ genre, stars })
  }
  return [options, state]
}

/** 近い★の順（±1、±2…。同じ距離なら低い★が先）。最初は stars そのもの */
export function starSearchOrder(stars: Stars): Stars[] {
  return [...STARS].sort((a, b) => Math.abs(a - stars) - Math.abs(b - stars) || a - b)
}

export type PickedQuestion = {
  readonly question: Question
  /** 手順 (3) で、ジャンルの既出をリセットしたあとの seenIds */
  readonly seenIds: readonly string[]
}

/**
 * 手作業のジャンルの問題を選ぶ（8.7 の手順 4）。次の順に試し、候補が1件以上になった時点で一様に抽選する。
 * (1) (G, ★s) で、seenIds にも recentIds にもないもの
 * (2) 近い★で、(1) と同じ条件のもの
 * (3) ジャンル G の ID を seenIds から除き、(G, ★s) → 近い★の順に、recentIds にないもの
 * (4) recentIds の制限も外す
 * ジャンルに問題が1問もなければ null。
 */
export function pickHandmadeQuestion(
  rng: RngState,
  genre: GenreId,
  stars: Stars,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
): RngResult<PickedQuestion | null> {
  const order = starSearchOrder(stars)
  const pool = (s: Stars) => ctx.index.byGenreStars.get(genreStarsKey(genre, s)) ?? []
  const seen = new Set(seenIds)
  const recent = new Set(recentIds)
  const firstMatch = (accept: (q: Question) => boolean): Question[] => {
    for (const s of order) {
      const found = pool(s).filter(accept)
      if (found.length > 0) return found
    }
    return []
  }
  const choose = (candidates: readonly Question[]): RngResult<Question> => {
    const [index, next] = nextInt(rng, 0, candidates.length - 1)
    return [at(candidates, index), next]
  }

  // (1)(2)
  const fresh = firstMatch((q) => !seen.has(q.id) && !recent.has(q.id))
  if (fresh.length > 0) {
    const [question, next] = choose(fresh)
    return [{ question, seenIds }, next]
  }
  // (3) ジャンル G の既出をリセットする
  const genreIds = new Set((ctx.index.byGenre.get(genre) ?? []).map((q) => q.id))
  const resetSeen = seenIds.filter((id) => !genreIds.has(id))
  const notRecent = firstMatch((q) => !recent.has(q.id))
  if (notRecent.length > 0) {
    const [question, next] = choose(notRecent)
    return [{ question, seenIds: resetSeen }, next]
  }
  // (4) 直近の制限も外す（ゲームは決して止めない）
  const any = firstMatch(() => true)
  if (any.length > 0) {
    const [question, next] = choose(any)
    return [{ question, seenIds: resetSeen }, next]
  }
  return [null, rng]
}

/** 問題を選ぶ（さんすうはその場で生成する）。ジャンルに問題がなければ null */
export function pickQuestion(
  rng: RngState,
  genre: GenreId,
  stars: Stars,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
): RngResult<PickedQuestion | null> {
  if (isGeneratedGenre(genre)) {
    const generated = generateSansu(rng, stars, ctx.balance)
    return [{ question: generated.question, seenIds }, generated.next]
  }
  return pickHandmadeQuestion(rng, genre, stars, seenIds, recentIds, ctx)
}

/** 選択肢（正解とまちがい3つ）を並べ替える */
export function shuffleChoices(rng: RngState, question: Question): RngResult<string[]> {
  return shuffle(rng, [question.correct, ...question.wrong])
}

/**
 * 出題記録の更新（8.7 の手順 6）。seenIds に足し、recentIds の末尾に足して window 件に切り詰め、
 * stats.shown を +1 する。生成した問題は記録しない（5.4）。
 */
export function recordShown(
  questions: SaveV1['questions'],
  recentIds: readonly string[],
  question: Question,
  window: number,
): { questions: SaveV1['questions']; recentIds: string[] } {
  if (isGeneratedQuestionId(question.id)) return { questions, recentIds: [...recentIds] }
  const stat = questions.stats[question.id] ?? { shown: 0, correct: 0 }
  return {
    questions: {
      seenIds: questions.seenIds.includes(question.id)
        ? questions.seenIds
        : [...questions.seenIds, question.id],
      stats: { ...questions.stats, [question.id]: { ...stat, shown: stat.shown + 1 } },
    },
    recentIds: window > 0 ? [...recentIds, question.id].slice(-window) : [],
  }
}

/** 正解を記録する（stats.correct を +1）。生成した問題は記録しない */
export function recordCorrect(
  questions: SaveV1['questions'],
  question: Question,
): SaveV1['questions'] {
  if (isGeneratedQuestionId(question.id)) return questions
  const stat = questions.stats[question.id] ?? { shown: 0, correct: 0 }
  return {
    ...questions,
    stats: { ...questions.stats, [question.id]: { ...stat, correct: stat.correct + 1 } },
  }
}
