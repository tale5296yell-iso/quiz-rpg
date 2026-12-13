// まちがいの選択肢を「よくある計算ミス」から作る（design.md 5.4）。
// 正解と同じもの・重複・負の数・整数でないものを除き、作り直しは maxRetries 回まで。
// それでも足りなければ「正解 ± k」（k = 2, 3, …）で埋める（無限ループにしない）。

import { at } from '../array.ts'
import { nextInt, type RngResult, type RngState } from '../random.ts'
import { afterFirstDiscount, answerOf, PERCENT, type SansuSpec, sumOf, TENTHS } from './spec.ts'

/** まちがいの選択肢の数（Question.wrong の長さ） */
const WRONG_COUNT = 3
/** 位取りの基数 */
const BASE = 10

/** 各位を、繰り上がりを忘れて足す（27 + 15 → 32） */
export function addWithoutCarry(a: number, b: number): number {
  let result = 0
  let place = 1
  let x = a
  let y = b
  while (x > 0 || y > 0) {
    result += (((x % BASE) + (y % BASE)) % BASE) * place
    x = Math.floor(x / BASE)
    y = Math.floor(y / BASE)
    place *= BASE
  }
  return result
}

/** 各位を、繰り下がりを忘れて大きい方から小さい方を引く（42 − 15 → 33） */
export function subtractWithoutBorrow(a: number, b: number): number {
  let result = 0
  let place = 1
  let x = a
  let y = b
  while (x > 0 || y > 0) {
    result += Math.abs((x % BASE) - (y % BASE)) * place
    x = Math.floor(x / BASE)
    y = Math.floor(y / BASE)
    place *= BASE
  }
  return result
}

/**
 * かけられる数の各位とかける数（1桁）の積を、繰り上がりを足さずに並べる（87 × 9 → 723）。
 * いちばん上の位だけは積をそのまま書く
 */
export function multiplyWithoutCarry(a: number, b: number): number {
  let result = 0
  let place = 1
  let x = a
  while (x >= BASE) {
    result += (((x % BASE) * b) % BASE) * place
    x = Math.floor(x / BASE)
    place *= BASE
  }
  return result + x * b * place
}

/** 答えに近い値。1桁の答えに ±10 は、ひと目でまちがいと分かるので使わない */
function nearValues(x: number): number[] {
  const near = [x + 1, x - 1, x + 2, x - 2, x + 3, x - 3]
  return x >= BASE ? [...near, x + BASE, x - BASE] : near
}

/** 1の位が正解と同じものだけ残す（1の位だけ計算して選べないように。★4・★5） */
function sameOnes(x: number, values: readonly number[]): number[] {
  return values.filter((v) => Number.isInteger(v) && v % BASE === x % BASE)
}

/** 桁数が正解と同じものだけ残す（桁の数だけで外せないように。★3 のわり算） */
function sameDigits(x: number, values: readonly number[]): number[] {
  return values.filter((v) => v > 0 && String(v).length === String(x).length)
}

/**
 * 先に入れる よくあるまちがい（罠）。2桁 × 1桁は、1の位が正解と同じもの
 * （くり上がりの忘れ・±10）を入れて、1の位の九九だけで選べないようにする（2026-12-13）
 */
export function mistakeKeys(spec: SansuSpec): number[] {
  if (spec.kind !== 'mul' || spec.a < BASE) return []
  const x = answerOf(spec)
  return [multiplyWithoutCarry(spec.a, spec.b), x + BASE, x - BASE]
}

/** 計算ミスの候補（重複や不正な値を含んでよい。選ぶ側で除く） */
export function mistakeCandidates(spec: SansuSpec): number[] {
  const x = answerOf(spec)
  const near = nearValues(x)
  switch (spec.kind) {
    case 'add': {
      // 「足すのにかけてしまう」は、1桁どうしのときだけ自然（45 + 67 → 3015 は、ひと目で分かる）
      const timesByMistake = spec.a < BASE && spec.b < BASE ? [spec.a * spec.b] : []
      return [...near, addWithoutCarry(spec.a, spec.b), spec.a - spec.b, ...timesByMistake]
    }
    case 'sub':
      return [...near, subtractWithoutBorrow(spec.a, spec.b), spec.a + spec.b]
    case 'mul':
      // かけ算をたし算にしてしまう（a + b）は、2桁 × 1桁では ひと目で外せるので九九だけ
      return [
        ...near,
        multiplyWithoutCarry(spec.a, spec.b),
        x + spec.a,
        x - spec.a,
        x + spec.b,
        x - spec.b,
        ...(spec.a < BASE ? [spec.a + spec.b] : []),
      ]
    case 'div': {
      // 十の位の あまりを下ろし忘れる（84 ÷ 6 → 10）。わる数・a − b は商と桁が合わず ひと目で外せるので使わない。
      // 正解と同じ桁数のものだけ残す（2026-12-13）
      const dropRemainder =
        Math.floor(Math.floor(spec.a / BASE) / spec.b) * BASE + Math.floor((spec.a % BASE) / spec.b)
      return sameDigits(x, [...near, dropRemainder, x + spec.b, x - spec.b])
    }
    case 'decimalAdd':
      // 小数点の位置ちがい（10倍・10分の1）も、よくあるミス
      return [...near, addWithoutCarry(spec.a, spec.b), spec.a - spec.b, x * TENTHS, x / TENTHS]
    case 'decimalSub':
      return [...near, subtractWithoutBorrow(spec.a, spec.b), spec.a + spec.b, x * TENTHS]
    case 'area':
      return [
        ...near,
        x + spec.width,
        x - spec.width,
        x + spec.height,
        2 * (spec.width + spec.height),
        spec.width + spec.height,
      ]
    case 'discount': {
      const off = (spec.price * spec.percent) / PERCENT
      return [off, spec.price - spec.percent, x + BASE * BASE, x - BASE * BASE, x + BASE, x - BASE]
    }
    case 'distance':
      return [...near, spec.speed + spec.hours, x + spec.speed, x - spec.speed]
    case 'speed':
      return [...near, spec.distance - spec.hours, x + spec.hours, x * spec.hours]
    case 'change': {
      const total = spec.price * spec.count
      return [total, x + spec.price, x - spec.price, x + BASE, x - BASE, spec.paid - spec.price]
    }
    case 'mulLarge': {
      // 2段目の部分積を、位をずらさずに足す（23 × 47 → 23 × 7 + 23 × 4）
      const ones = spec.b % BASE
      const tens = (spec.b - ones) / BASE
      return sameOnes(x, [
        spec.a * ones + spec.a * tens,
        x + BASE,
        x - BASE,
        x + 2 * BASE,
        x - 2 * BASE,
        x + BASE * BASE,
        x - BASE * BASE,
        x + BASE * spec.a,
        x - BASE * spec.a,
      ])
    }
    case 'subLarge':
      return sameOnes(x, [
        subtractWithoutBorrow(spec.a, spec.b),
        x + BASE,
        x - BASE,
        x + BASE * BASE,
        x - BASE * BASE,
        x + BASE * BASE * BASE,
        x - BASE * BASE * BASE,
        x + 2 * BASE * BASE,
        x - 2 * BASE * BASE,
      ])
    case 'decimalMul':
      // 10倍した整数で。±1.0、±2.0、小数点の位置ちがい（10倍）、繰り上がりの忘れ
      return sameOnes(x, [
        x + BASE,
        x - BASE,
        x + 2 * BASE,
        x - 2 * BASE,
        x + 3 * BASE,
        x * TENTHS,
        multiplyWithoutCarry(spec.a, spec.b),
      ])
    case 'discountTwice': {
      const first = afterFirstDiscount(spec)
      // 割合をまとめて引く（20%引きの10%引き → 30%引き）、1回だけ引く
      return [
        (spec.price * (PERCENT - spec.p1 - spec.p2)) / PERCENT,
        first,
        (spec.price * (PERCENT - spec.p2)) / PERCENT,
        x + BASE * BASE,
        x - BASE * BASE,
        x + BASE,
        x - BASE,
      ]
    }
    case 'kmhToMps': {
      const step = 5
      return [x + step, x - step, x + 2 * step, x - 2 * step, spec.kmh / 6, x + 2, x - 2].filter(
        (v) => v > 0,
      )
    }
    case 'average': {
      const total = sumOf(spec.values)
      return [...near, total / (spec.values.length - 1), x + 5, x - 5]
    }
  }
}

/** まちがいの選択肢の値を3つ選ぶ */
export function pickWrongValues(
  rng: RngState,
  spec: SansuSpec,
  maxRetries: number,
): RngResult<readonly [number, number, number]> {
  return pickWrongNumbers(
    rng,
    answerOf(spec),
    mistakeCandidates(spec),
    mistakeKeys(spec),
    maxRetries,
  )
}

/**
 * 正解 answer に対するまちがいの選択肢を、候補から3つ選ぶ。
 * keys（考え方のまちがいから来る「罠」）は、正解より小さい選択肢の数の決めに合う限り、先に入れる
 * （ひらめき型の問題。puzzle.ts）
 */
export function pickWrongNumbers(
  rng: RngState,
  answer: number,
  candidates: readonly number[],
  keys: readonly number[],
  maxRetries: number,
): RngResult<readonly [number, number, number]> {
  const chosen: number[] = []
  // 正解をはさんで同じだけ離れた2つ（x − 1 と x + 1、x − 10 と x + 10 など）を並べると、「真ん中が正解」と分かってしまう
  const usable = (value: number) =>
    Number.isInteger(value) &&
    value >= 0 &&
    value !== answer &&
    !chosen.includes(value) &&
    !chosen.includes(2 * answer - value)
  // 正解より小さい選択肢の数を先に決める。ミスの向きの偏り（ひき算のミスは大きくなりやすい、など）から、
  // 「いちばん小さいのが正解」のような手がかりが出ないようにする
  const [below, afterBelow] = nextInt(rng, 0, WRONG_COUNT)
  const fits = (value: number) =>
    value < answer
      ? chosen.filter((v) => v < answer).length < below
      : chosen.filter((v) => v > answer).length < WRONG_COUNT - below
  // 罠は、決めた数に合う限り先に入れる（いつも入れると、罠の向きが「正解はいちばん大きくない」などの手がかりになる）
  for (const key of keys) {
    if (chosen.length < WRONG_COUNT && usable(key) && fits(key)) chosen.push(key)
  }
  let state = afterBelow
  // 1周目は決めた数に合うものだけ、2周目は数を気にせず選ぶ
  for (const strict of [true, false]) {
    for (let i = 0; i < maxRetries && chosen.length < WRONG_COUNT; i++) {
      const [index, next] = nextInt(state, 0, candidates.length - 1)
      state = next
      const value = at(candidates, index)
      if (usable(value) && (!strict || fits(value))) chosen.push(value)
    }
  }
  // 足りなければ「正解 ± k」で埋める。「正解 + k」はいずれ必ず使えるので、止まる
  for (let k = 2; chosen.length < WRONG_COUNT; k++) {
    if (usable(answer - k) && fits(answer - k)) chosen.push(answer - k)
    else if (usable(answer + k)) chosen.push(answer + k)
  }
  return [[at(chosen, 0), at(chosen, 1), at(chosen, 2)], state]
}
