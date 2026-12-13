// ひらめき型の問題（puzzle.ts）の数を選ぶ。★ごとに使う型と、数の範囲を決める（design.md 5.4）。

import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose, intStep } from './pick.ts'
import type { PuzzleSpec } from './puzzle.ts'

type Gen = (rng: RngState) => RngResult<PuzzleSpec>

// ── ★3 ─────────────────────────────────────────────
/** 同じだけふえる並び：はじめの数と、ふえる数 */
const STEP_FIRST = { min: 1, max: 20 } as const
const STEP = { min: 3, max: 9 } as const
/** 何番目の数を聞くか（すぐ次ではなく、ふえる回数を数える気づきが要るように） */
const STEP_NTH = { min: 8, max: 12 } as const
/** ふえ方が1ずつ大きくなる並び：はじめの数と、最初のふえ方 */
const GROW_FIRST = { min: 1, max: 10 } as const
const GROW_GAP = { min: 1, max: 3 } as const
/** 99 + 99 + … の数と回数 */
const NEAR_HUNDRED = [99, 98] as const
const REPEAT = { min: 3, max: 5 } as const
/** 25 × k × 4 の k（4 は選ばない） */
const MUL25X4_K = [3, 5, 6, 7, 8, 9] as const
/** 曜日：何日後か */
const DAYS_STAR3 = { min: 15, max: 29 } as const
const DAYS_STAR4 = { min: 30, max: 100 } as const
const WEEKDAY = { min: 0, max: 6 } as const
/** 時計：ちょうどの時刻（★3 は小さいほうの角度がそのまま 30 × 時、★4 は 12 から引く） */
const HOUR_STAR3 = { min: 1, max: 5 } as const
const HOUR_STAR4 = { min: 7, max: 11 } as const
/** まっすぐな道の植木：間かく（m）と、間の数 */
const LINE_GAP = { min: 2, max: 5 } as const
const LINE_SPACES = { min: 4, max: 10 } as const
/** 見積もり：3桁 × 1桁（★3）、3桁 × 2桁（★4） */
const EST3_A = { min: 102, max: 998 } as const
const EST3_B = { min: 3, max: 9 } as const
const EST4_A = { min: 102, max: 998 } as const
const EST4_B = { min: 12, max: 98 } as const

// ── ★4 ─────────────────────────────────────────────
/** 前の2つをたす並びの、はじめの2つ */
const FIB_START = { min: 1, max: 5 } as const
/** 2倍ずつの並びの、はじめの数 */
const DOUBLE_FIRST = { min: 1, max: 5 } as const
/** 同じ数どうしのかけ算の並びの、はじめの数 */
const SQUARE_FIRST = { min: 1, max: 5 } as const
/** 25 × (4 × j) の j */
const MUL25_J = { min: 3, max: 9 } as const
/** 125 × k × 8 の k */
const MUL125_K = { min: 3, max: 9 } as const
/** まるい池の植木：間かく（m）と、間の数 */
const CIRCLE_GAP = { min: 2, max: 6 } as const
const CIRCLE_SPACES = { min: 8, max: 20 } as const
/** 倍数の数：上限と、何の倍数か */
const MULT_LIMIT = { min: 30, max: 100 } as const
const MULT_K = { min: 3, max: 9 } as const
/** ツルカメ：あわせての数 */
const ANIMALS = { min: 4, max: 12 } as const

// ── ★5 ─────────────────────────────────────────────
/** 1を何回 2倍するか */
const DOUBLINGS = { min: 6, max: 10 } as const
/** (n − 1) × (n + 1) の n（10の倍数） */
const SQUARE_BASE = { min: 20, max: 90, step: 10 } as const
/** 1 から n までの和の n（10の倍数） */
const SUM_TO = { min: 10, max: 100, step: 10 } as const
/** a × 99 の a */
const MUL99_A = { min: 12, max: 89 } as const
/** 時計の ○時30分 */
const HOUR_HALF = { min: 1, max: 11 } as const
/** 丸太：1回の秒と、いくつに分けるか（「○つ」と数えるので 9 まで） */
const CUT_SECONDS = { min: 2, max: 9 } as const
const PIECES = { min: 3, max: 9 } as const
/** 両方の倍数：上限（10きざみ）と、互いに素な組 */
const BOTH_LIMIT = { min: 50, max: 200, step: 10 } as const
const COPRIME_PAIRS = [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [2, 7],
  [3, 7],
  [4, 5],
] as const
/** 年齢算：何倍か、そのときの子の年、何年後か（親が20才以上になる範囲） */
const AGE_TIMES = { min: 2, max: 4 } as const
const CHILD_THEN = {
  2: { min: 14, max: 20 },
  3: { min: 10, max: 15 },
  4: { min: 8, max: 12 },
} as const
const AGE_YEARS = { min: 2, max: 7 } as const
/** 出会い：分速（10きざみ、ちがう2つ）と、何分後か */
const WALK = { min: 40, max: 90, step: 10 } as const
const MEET_MINUTES = { min: 5, max: 20 } as const

const seqStep: Gen = (rng) => {
  const [first, r1] = nextInt(rng, STEP_FIRST.min, STEP_FIRST.max)
  const [step, r2] = nextInt(r1, STEP.min, STEP.max)
  const [nth, r3] = nextInt(r2, STEP_NTH.min, STEP_NTH.max)
  return [{ kind: 'seqStep', first, step, nth }, r3]
}
const seqGrow: Gen = (rng) => {
  const [first, r1] = nextInt(rng, GROW_FIRST.min, GROW_FIRST.max)
  const [gap, r2] = nextInt(r1, GROW_GAP.min, GROW_GAP.max)
  return [{ kind: 'seqGrow', first, gap }, r2]
}
const repeatAdd: Gen = (rng) => {
  const [base, r1] = choose(rng, NEAR_HUNDRED)
  const [count, r2] = nextInt(r1, REPEAT.min, REPEAT.max)
  return [{ kind: 'repeatAdd', base, count }, r2]
}
const mul25x4: Gen = (rng) => {
  const [k, r1] = choose(rng, MUL25X4_K)
  return [{ kind: 'mul25x4', k }, r1]
}
const weekday =
  (days: { readonly min: number; readonly max: number }): Gen =>
  (rng) => {
    const [today, r1] = nextInt(rng, WEEKDAY.min, WEEKDAY.max)
    const [d, r2] = nextInt(r1, days.min, days.max)
    return [{ kind: 'weekday', today, days: d }, r2]
  }
const clockHour =
  (hours: { readonly min: number; readonly max: number }): Gen =>
  (rng) => {
    const [hour, r1] = nextInt(rng, hours.min, hours.max)
    return [{ kind: 'clockHour', hour }, r1]
  }
const treeLine: Gen = (rng) => {
  const [gap, r1] = nextInt(rng, LINE_GAP.min, LINE_GAP.max)
  const [spaces, r2] = nextInt(r1, LINE_SPACES.min, LINE_SPACES.max)
  return [{ kind: 'treeLine', gap, spaces }, r2]
}
const estimate =
  (
    as: { readonly min: number; readonly max: number },
    bs: { readonly min: number; readonly max: number },
  ): Gen =>
  (rng) => {
    const [a, r1] = nextInt(rng, as.min, as.max)
    const [b, r2] = nextInt(r1, bs.min, bs.max)
    return [{ kind: 'estimate', a, b }, r2]
  }

const seqFib: Gen = (rng) => {
  const [a, r1] = nextInt(rng, FIB_START.min, FIB_START.max)
  const [b, r2] = nextInt(r1, FIB_START.min, FIB_START.max)
  return [{ kind: 'seqFib', a, b }, r2]
}
const seqDouble: Gen = (rng) => {
  const [first, r1] = nextInt(rng, DOUBLE_FIRST.min, DOUBLE_FIRST.max)
  return [{ kind: 'seqDouble', first }, r1]
}
const seqSquare: Gen = (rng) => {
  const [n, r1] = nextInt(rng, SQUARE_FIRST.min, SQUARE_FIRST.max)
  return [{ kind: 'seqSquare', n }, r1]
}
const mul25: Gen = (rng) => {
  const [j, r1] = nextInt(rng, MUL25_J.min, MUL25_J.max)
  return [{ kind: 'mul25', j }, r1]
}
const mul125x8: Gen = (rng) => {
  const [k, r1] = nextInt(rng, MUL125_K.min, MUL125_K.max)
  return [{ kind: 'mul125x8', k }, r1]
}
const treeCircle: Gen = (rng) => {
  const [gap, r1] = nextInt(rng, CIRCLE_GAP.min, CIRCLE_GAP.max)
  const [spaces, r2] = nextInt(r1, CIRCLE_SPACES.min, CIRCLE_SPACES.max)
  return [{ kind: 'treeCircle', gap, spaces }, r2]
}
const multiples: Gen = (rng) => {
  const [limit, r1] = nextInt(rng, MULT_LIMIT.min, MULT_LIMIT.max)
  const [k, r2] = nextInt(r1, MULT_K.min, MULT_K.max)
  return [{ kind: 'multiples', limit, k }, r2]
}
const craneTurtle: Gen = (rng) => {
  const [animals, r1] = nextInt(rng, ANIMALS.min, ANIMALS.max)
  const [turtles, r2] = nextInt(r1, 1, animals - 1)
  return [{ kind: 'craneTurtle', animals, turtles }, r2]
}

const powerTwo: Gen = (rng) => {
  const [count, r1] = nextInt(rng, DOUBLINGS.min, DOUBLINGS.max)
  return [{ kind: 'powerTwo', count }, r1]
}
const diffSquares: Gen = (rng) => {
  const [n, r1] = intStep(rng, SQUARE_BASE.min, SQUARE_BASE.max, SQUARE_BASE.step)
  return [{ kind: 'diffSquares', n }, r1]
}
const sumTo: Gen = (rng) => {
  const [n, r1] = intStep(rng, SUM_TO.min, SUM_TO.max, SUM_TO.step)
  return [{ kind: 'sumTo', n }, r1]
}
const mul99: Gen = (rng) => {
  const [a, r1] = nextInt(rng, MUL99_A.min, MUL99_A.max)
  return [{ kind: 'mul99', a }, r1]
}
const clockHalf: Gen = (rng) => {
  const [hour, r1] = nextInt(rng, HOUR_HALF.min, HOUR_HALF.max)
  return [{ kind: 'clockHalf', hour }, r1]
}
const cutLog: Gen = (rng) => {
  const [seconds, r1] = nextInt(rng, CUT_SECONDS.min, CUT_SECONDS.max)
  const [pieces, r2] = nextInt(r1, PIECES.min, PIECES.max)
  return [{ kind: 'cutLog', seconds, pieces }, r2]
}
const multiplesBoth: Gen = (rng) => {
  const [limit, r1] = intStep(rng, BOTH_LIMIT.min, BOTH_LIMIT.max, BOTH_LIMIT.step)
  const [[a, b], r2] = choose(r1, COPRIME_PAIRS)
  return [{ kind: 'multiplesBoth', limit, a, b }, r2]
}
const age: Gen = (rng) => {
  const [times, r1] = nextInt(rng, AGE_TIMES.min, AGE_TIMES.max)
  const range = times === 2 ? CHILD_THEN[2] : times === 3 ? CHILD_THEN[3] : CHILD_THEN[4]
  const [childThen, r2] = nextInt(r1, range.min, range.max)
  const [years, r3] = nextInt(r2, AGE_YEARS.min, AGE_YEARS.max)
  return [{ kind: 'age', times, childThen, years }, r3]
}
const meet: Gen = (rng) => {
  const [v1, r1] = intStep(rng, WALK.min, WALK.max, WALK.step)
  const [v2raw, r2] = intStep(r1, WALK.min, WALK.max - WALK.step, WALK.step)
  // v1 と同じにならないよう、v1 以上なら1つずらす
  const v2 = v2raw >= v1 ? v2raw + WALK.step : v2raw
  const [minutes, r3] = nextInt(r2, MEET_MINUTES.min, MEET_MINUTES.max)
  return [{ kind: 'meet', v1, v2, minutes }, r3]
}

/** ★ごとの型（同じ重みで選ぶ） */
const STAR3: readonly Gen[] = [
  seqStep,
  seqGrow,
  repeatAdd,
  mul25x4,
  weekday(DAYS_STAR3),
  clockHour(HOUR_STAR3),
  treeLine,
  estimate(EST3_A, EST3_B),
]
const STAR4: readonly Gen[] = [
  seqFib,
  seqDouble,
  seqSquare,
  mul25,
  mul125x8,
  weekday(DAYS_STAR4),
  clockHour(HOUR_STAR4),
  treeCircle,
  estimate(EST4_A, EST4_B),
  multiples,
  craneTurtle,
]
const STAR5: readonly Gen[] = [
  powerTwo,
  diffSquares,
  sumTo,
  mul99,
  clockHalf,
  cutLog,
  multiplesBoth,
  age,
  meet,
]

function fromList(list: readonly Gen[]): Gen {
  return (rng) => {
    const [gen, r1] = choose(rng, list)
    return gen(r1)
  }
}

export const generatePuzzleStar3 = fromList(STAR3)
export const generatePuzzleStar4 = fromList(STAR4)
export const generatePuzzleStar5 = fromList(STAR5)
