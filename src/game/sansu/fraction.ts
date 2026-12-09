// ★4 の分数のたし算（分母がちがう、答えは1より小さい）。
// 答えは約分した分数の文字列（"5/6"）なので、整数で扱うほかの問題とは別に、選択肢もここで作る。

import { at } from '../array.ts'
import { nextInt, type RngResult, type RngState } from '../random.ts'
import { choose } from './pick.ts'

export type FractionSpec = {
  readonly kind: 'fractionAdd'
  readonly n1: number
  readonly d1: number
  readonly n2: number
  readonly d2: number
}

type Fraction = { readonly n: number; readonly d: number }

/** 分母の候補 */
const DENOMINATORS = [2, 3, 4, 5, 6, 8, 9, 10] as const
/** 通分した分母の上限（大きすぎると暗算で解けない） */
const MAX_COMMON_DENOMINATOR = 30
/** 条件に合う組を探す回数（見つからなければ 1/2 + 1/3） */
const MAX_TRIES = 30
/** まちがいの選択肢の数 */
const WRONG_COUNT = 3

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b
}

function reduce(f: Fraction): Fraction {
  const g = gcd(f.n, f.d)
  return { n: f.n / g, d: f.d / g }
}

export function formatFraction(f: Fraction): string {
  return f.d === 1 ? `${f.n}` : `${f.n}/${f.d}`
}

/** 答え（約分した分数） */
export function fractionAnswer(spec: FractionSpec): Fraction {
  const l = lcm(spec.d1, spec.d2)
  return reduce({ n: (spec.n1 * l) / spec.d1 + (spec.n2 * l) / spec.d2, d: l })
}

export function generateFraction(rng: RngState): RngResult<FractionSpec> {
  let state = rng
  for (let i = 0; i < MAX_TRIES; i++) {
    const [d1, r1] = choose(state, DENOMINATORS)
    const [d2, r2] = choose(r1, DENOMINATORS)
    const [n1, r3] = nextInt(r2, 1, d1 - 1)
    const [n2, r4] = nextInt(r3, 1, d2 - 1)
    state = r4
    const spec = { kind: 'fractionAdd', n1, d1, n2, d2 } as const
    const sum = fractionAnswer(spec)
    // 分母がちがい（通分して30以下）、どちらも約分ずみで、答えが1より小さい
    if (
      d1 !== d2 &&
      lcm(d1, d2) <= MAX_COMMON_DENOMINATOR &&
      gcd(n1, d1) === 1 &&
      gcd(n2, d2) === 1 &&
      sum.n < sum.d
    ) {
      return [spec, state]
    }
  }
  return [{ kind: 'fractionAdd', n1: 1, d1: 2, n2: 1, d2: 3 }, state]
}

/** よくあるミス：分母どうし・分子どうしを足す、分母をかけるだけ、通分して約分しない、など */
function fractionMistakes(spec: FractionSpec): Fraction[] {
  const x = fractionAnswer(spec)
  const l = lcm(spec.d1, spec.d2)
  const rawN = (spec.n1 * l) / spec.d1 + (spec.n2 * l) / spec.d2
  return [
    reduce({ n: spec.n1 + spec.n2, d: spec.d1 + spec.d2 }),
    reduce({ n: spec.n1 + spec.n2, d: l }),
    reduce({ n: spec.n1 + spec.n2, d: spec.d1 * spec.d2 }),
    reduce({ n: spec.n1 * spec.n2, d: spec.d1 * spec.d2 }),
    { n: x.n + 1, d: x.d },
    { n: x.n - 1, d: x.d },
    { n: x.n, d: x.d + 1 },
    reduce({ n: rawN + 1, d: l }),
  ].map(reduce)
}

/** まちがいの選択肢（約分した分数の文字列）を3つ選ぶ */
export function pickWrongFractions(
  rng: RngState,
  spec: FractionSpec,
): RngResult<readonly [string, string, string]> {
  const answer = formatFraction(fractionAnswer(spec))
  const candidates = fractionMistakes(spec)
    .filter((f) => f.n > 0 && f.d > 1)
    .map(formatFraction)
  const chosen: string[] = []
  let state = rng
  // 候補を乱数で並べかえて、前から使う
  const pool = [...candidates]
  while (pool.length > 0 && chosen.length < WRONG_COUNT) {
    const [index, next] = nextInt(state, 0, pool.length - 1)
    state = next
    const [value] = pool.splice(index, 1)
    if (value !== undefined && value !== answer && !chosen.includes(value)) chosen.push(value)
  }
  // 足りなければ、答えの分子を k ずつ大きくした分数で埋める
  const x = fractionAnswer(spec)
  for (let k = 2; chosen.length < WRONG_COUNT; k++) {
    const value = formatFraction(reduce({ n: x.n + k, d: x.d }))
    if (value !== answer && !chosen.includes(value)) chosen.push(value)
  }
  return [[at(chosen, 0), at(chosen, 1), at(chosen, 2)], state]
}

export function renderFraction(spec: FractionSpec): { text: string; explanation: string } {
  const l = lcm(spec.d1, spec.d2)
  const a = (spec.n1 * l) / spec.d1
  const b = (spec.n2 * l) / spec.d2
  const answer = formatFraction(fractionAnswer(spec))
  const raw = `${a + b}/${l}`
  const tail = raw === answer ? '' : ` = ${answer}`
  return {
    text: `${spec.n1}/${spec.d1} + ${spec.n2}/${spec.d2} は いくつ？`,
    explanation: `{分母|ぶんぼ}を ${l}に そろえると ${a}/${l} + ${b}/${l} = ${raw}${tail}`,
  }
}
