// 出題（design.md 4.3・8.7、M2 の 2.6・D6）。
// ジャンルの候補、★の先出し、★の決め方、問題を選ぶ手順 (1)〜(4)、選択肢のシャッフル、出題記録の更新。

import type { GenreOption, Save } from '../data/saveSchema.ts'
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

/** 出題の記録（★の先出しで、実際に出せる★を求めるのに使う） */
export type QuestionHistory = {
  readonly seenIds: readonly string[]
  readonly recentIds: readonly string[]
}

/**
 * ジャンルの候補。問題が1問以上あるジャンルから、重複なしで一様に選ぶ（出せるジャンルが少なければ全部）。
 * チュートリアル戦では、弱点のジャンル（問題があれば）を必ず入れる。
 * ★の先出しなら、候補ごとに★も決める。見せる★は、抽選した★から 問題を選ぶ手順 (1)〜(4) で実際に出る★にする
 * （ボタンの★と出る問題の★を必ずそろえる。★5 を見尽くしたジャンルで ★2 が出て、大技の ためが 4 しか入らなかった。ユーザーの指摘）
 * avoid のジャンルは、ほかで足りなければ使う（よびなおし で今の4つ以外から引き直す。M15 の D1）
 */
export function makeGenreOptions(
  rng: RngState,
  difficulty: Difficulty,
  tutorial: TutorialStars | null,
  history: QuestionHistory,
  ctx: GameContext,
  avoid: readonly GenreId[] = [],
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
    const fresh = available.filter((g) => !avoid.includes(g))
    const [picked, r1] = sample(state, fresh, Math.min(count, fresh.length))
    const [extra, r2] = sample(
      r1,
      available.filter((g) => avoid.includes(g)),
      count - picked.length,
    )
    const [ordered, r3] = extra.length === 0 ? [picked, r2] : shuffle(r2, [...picked, ...extra])
    genres = ordered
    state = r3
  }
  if (!ctx.balance.starPreview) {
    return [genres.map((genre) => ({ genre })), state]
  }
  const options: GenreOption[] = []
  for (const genre of genres) {
    const [drawn, next] = decideStars(state, genre, difficulty, tutorial, ctx.balance)
    state = next
    options.push({
      genre,
      stars: resolveStars(genre, drawn, history.seenIds, history.recentIds, ctx, difficulty),
    })
  }
  return [options, state]
}

/** 近い★の順（±1、±2…。同じ距離なら低い★が先）。最初は stars そのもの */
export function starSearchOrder(stars: Stars): Stars[] {
  return [...STARS].sort((a, b) => Math.abs(a - stars) - Math.abs(b - stars) || a - b)
}

type PlayerStats = Save['questions']['stats']

/** ★・一巡・直近の条件を満たした候補の中でだけ、まだ見ていない問題を優先する。 */
function weightedQuestion(
  rng: RngState,
  pool: readonly Question[],
  stats?: PlayerStats,
): RngResult<Question> {
  const weights = pool.map(({ id }) => {
    const stat = stats?.[id]
    if (!stat?.shown) return 4
    if (!stat.correct) return 3
    return stat.correct === 1 ? 2 : 1
  })
  // 同じ重みなら以前と同じ範囲・乱数で引く。
  if (weights.every((w) => w === weights[0])) {
    const [index, next] = nextInt(rng, 0, pool.length - 1)
    return [at(pool, index), next]
  }
  const [draw, next] = nextInt(
    rng,
    1,
    weights.reduce((sum, w) => sum + w, 0),
  )
  let cumulative = 0
  const index = weights.findIndex((w) => {
    cumulative += w
    return cumulative >= draw
  })
  return [at(pool, index), next]
}

export type PickedQuestion = {
  readonly question: Question
  /** 手順 (3) で、ジャンルの既出をリセットしたあとの seenIds */
  readonly seenIds: readonly string[]
}

/**
 * 手作業のジャンルの問題を選ぶ（8.7 の手順 4）。次の順に試し、候補が1件以上になった時点でプレイヤーの履歴を使って抽選する。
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
  difficulty?: Difficulty,
  stats?: PlayerStats,
): RngResult<PickedQuestion | null> {
  const found = findCandidates(genre, stars, seenIds, recentIds, ctx, difficulty)
  if (found === null) return [null, rng]
  const [question, next] = weightedQuestion(rng, found.candidates, stats)
  if (!found.resetSeen) return [{ question, seenIds }, next]
  // のんびりの復習では、ほかの★の既出記録を残す。
  const resetPool =
    difficulty === 'relaxed'
      ? ctx.index.byGenreStars.get(genreStarsKey(genre, question.stars))
      : ctx.index.byGenre.get(genre)
  const genreIds = new Set((resetPool ?? []).map((q) => q.id))
  return [{ question, seenIds: seenIds.filter((id) => !genreIds.has(id)) }, next]
}

/**
 * 手順 (1)〜(4) で、候補が見つかる★と、その★の候補（抽選の前まで。乱数を使わない）。
 * ジャンルに問題がなければ null
 */
function findCandidates(
  genre: GenreId,
  stars: Stars,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
  difficulty?: Difficulty,
): { readonly stars: Stars; readonly candidates: Question[]; readonly resetSeen: boolean } | null {
  const order = starSearchOrder(stars)
  const pool = (s: Stars) => ctx.index.byGenreStars.get(genreStarsKey(genre, s)) ?? []
  const seen = new Set(seenIds)
  const recent = new Set(recentIds)
  const firstMatch = (accept: (q: Question) => boolean) => {
    for (const s of order) {
      const candidates = pool(s).filter(accept)
      if (candidates.length > 0) return { stars: s, candidates }
    }
    return null
  }
  // のんびりは★ごとに一巡させる。終盤に★1を見尽くしても難しくしない。
  // 同じ★がすべて直近なら、近い★を探して連続出題を避ける。
  if (difficulty === 'relaxed') {
    for (const s of order) {
      const available = pool(s).filter((q) => !recent.has(q.id))
      if (available.length === 0) continue
      const fresh = available.filter((q) => !seen.has(q.id))
      return {
        stars: s,
        candidates: fresh.length ? fresh : available,
        resetSeen: fresh.length === 0,
      }
    }
  }
  // (1)(2)
  const fresh = firstMatch((q) => !seen.has(q.id) && !recent.has(q.id))
  if (fresh !== null) return { ...fresh, resetSeen: false }
  // (3) ジャンル G の既出をリセットして、直近にないもの
  const notRecent = firstMatch((q) => !recent.has(q.id))
  if (notRecent !== null) return { ...notRecent, resetSeen: true }
  // (4) 直近の制限も外す（ゲームは決して止めない）
  const any = firstMatch(() => true)
  return any === null ? null : { ...any, resetSeen: true }
}

/**
 * 抽選した★から、実際に出る問題の★（★の先出しで見せる★）。手作業のジャンルでは手順 (1)〜(4) と同じ探し方で、
 * その★に出せる問題がなければ近い★になる。さんすう（その場で作る）と、問題が1問もないジャンルは、抽選した★のまま
 */
export function resolveStars(
  genre: GenreId,
  stars: Stars,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
  difficulty?: Difficulty,
): Stars {
  if (isGeneratedGenre(genre)) return stars
  return findCandidates(genre, stars, seenIds, recentIds, ctx, difficulty)?.stars ?? stars
}

/** 問題を選ぶ（さんすうはその場で生成する）。ジャンルに問題がなければ null */
export function pickQuestion(
  rng: RngState,
  genre: GenreId,
  stars: Stars,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
  difficulty?: Difficulty,
  stats?: PlayerStats,
): RngResult<PickedQuestion | null> {
  if (isGeneratedGenre(genre)) {
    const generated = generateSansu(rng, stars, ctx.balance)
    return [{ question: generated.question, seenIds }, generated.next]
  }
  return pickHandmadeQuestion(rng, genre, stars, seenIds, recentIds, ctx, difficulty, stats)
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
  questions: Save['questions'],
  recentIds: readonly string[],
  question: Question,
  window: number,
): { questions: Save['questions']; recentIds: string[] } {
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
export function recordCorrect(questions: Save['questions'], question: Question): Save['questions'] {
  if (isGeneratedQuestionId(question.id)) return questions
  const stat = questions.stats[question.id] ?? { shown: 0, correct: 0 }
  return {
    ...questions,
    stats: { ...questions.stats, [question.id]: { ...stat, correct: stat.correct + 1 } },
  }
}

/** べつのみち（M23）でさんすうを作り直す回数の上限（同じ問題になったら作り直す） */
const SWAP_REGENERATE_TRIES = 5

/**
 * べつのみち（いそ の スキル。M23 の Q1）：今の問題を、同じジャンル・同じ★の別の問題に替えられるか。
 * さんすうは作り直せるので いつでも。手作業のジャンルは、同じジャンル・同じ★に ほかの問題があるとき
 */
export function canSwapQuestion(current: Question, ctx: GameContext): boolean {
  if (isGeneratedGenre(current.genre)) return true
  const pool = ctx.index.byGenreStars.get(genreStarsKey(current.genre, current.stars)) ?? []
  return pool.some((q) => q.id !== current.id)
}

/**
 * べつのみち：同じジャンル・同じ★の、今とは別の問題を選ぶ。まだ出していない・直近に出していないものを先に選ぶ
 * （★はずらさない。今の問題は選ばない）。替えられなければ null
 */
export function pickSwapQuestion(
  rng: RngState,
  current: Question,
  seenIds: readonly string[],
  recentIds: readonly string[],
  ctx: GameContext,
  stats?: PlayerStats,
): RngResult<Question | null> {
  if (isGeneratedGenre(current.genre)) {
    let next = rng
    for (let i = 0; i < SWAP_REGENERATE_TRIES; i++) {
      const generated = generateSansu(next, current.stars, ctx.balance)
      next = generated.next
      if (generated.question.text !== current.text) return [generated.question, next]
    }
    return [null, next]
  }
  const pool = (
    ctx.index.byGenreStars.get(genreStarsKey(current.genre, current.stars)) ?? []
  ).filter((q) => q.id !== current.id)
  const seen = new Set(seenIds)
  const recent = new Set(recentIds)
  const fresh = pool.filter((q) => !seen.has(q.id) && !recent.has(q.id))
  const notRecent = pool.filter((q) => !recent.has(q.id))
  const candidates = fresh.length > 0 ? fresh : notRecent.length > 0 ? notRecent : pool
  if (candidates.length === 0) return [null, rng]
  return weightedQuestion(rng, candidates, stats)
}
