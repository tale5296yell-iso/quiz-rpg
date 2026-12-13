// ★3〜★5 の「ひらめき型」の問題（design.md 5.4。2026-12-12 いその決定）。
// 計算の量ではなく、気づき（きまり・くふう・考え方）で難しさを出す。型は決まっていて、数だけを変える。
// 答えは spec から計算するので、必ず正しい。まちがいの選択肢は、考え方のまちがい（罠）から先に作る。

import { at } from '../array.ts'
import { nextInt, type RngResult, type RngState } from '../random.ts'
import { pickWrongNumbers } from './mistakes.ts'
import type { SansuText } from './spec.ts'

export type PuzzleSpec =
  /** 同じだけふえる並び（4つ見せて、nth 番目。2026-12-13 に「5つ目」から改めた） */
  | {
      readonly kind: 'seqStep'
      readonly first: number
      readonly step: number
      readonly nth: number
    }
  /** ふえ方が1ずつ大きくなる並び（5つ見せて、6つ目） */
  | { readonly kind: 'seqGrow'; readonly first: number; readonly gap: number }
  /** 前の2つをたす並び（6つ見せて、7つ目） */
  | { readonly kind: 'seqFib'; readonly a: number; readonly b: number }
  /** 2倍ずつの並び（5つ見せて、6つ目） */
  | { readonly kind: 'seqDouble'; readonly first: number }
  /** 同じ数どうしのかけ算の並び（n×n から4つ見せて、5つ目） */
  | { readonly kind: 'seqSquare'; readonly n: number }
  /** 1を count 回 2倍する */
  | { readonly kind: 'powerTwo'; readonly count: number }
  /** 99 + 99 + 99 のように、100 に近い数を count 回たす */
  | { readonly kind: 'repeatAdd'; readonly base: number; readonly count: number }
  /** 25 × k × 4（25 × 4 を先に） */
  | { readonly kind: 'mul25x4'; readonly k: number }
  /** 25 × (4 × j) */
  | { readonly kind: 'mul25'; readonly j: number }
  /** 125 × k × 8（125 × 8 を先に） */
  | { readonly kind: 'mul125x8'; readonly k: number }
  /** (n − 1) × (n + 1) = n × n − 1 */
  | { readonly kind: 'diffSquares'; readonly n: number }
  /** 1 から n までの和 */
  | { readonly kind: 'sumTo'; readonly n: number }
  /** a × 99 = a × 100 − a */
  | { readonly kind: 'mul99'; readonly a: number }
  /** 曜日（0 = 日曜日）。today から days 日後 */
  | { readonly kind: 'weekday'; readonly today: number; readonly days: number }
  /** hour 時ちょうどの、2本の針の間の小さいほうの角度 */
  | { readonly kind: 'clockHour'; readonly hour: number }
  /** hour 時30分の、2本の針の間の小さいほうの角度（短い針も動く） */
  | { readonly kind: 'clockHalf'; readonly hour: number }
  /** まっすぐな道に、gap m おきに、両はしにも植える（道の長さ = gap × spaces） */
  | { readonly kind: 'treeLine'; readonly gap: number; readonly spaces: number }
  /** まるい池のまわりに、gap m おきに植える（まわり = gap × spaces） */
  | { readonly kind: 'treeCircle'; readonly gap: number; readonly spaces: number }
  /** 1回 seconds 秒で切れる丸太を、pieces つに切り分ける */
  | { readonly kind: 'cutLog'; readonly seconds: number; readonly pieces: number }
  /** a × b にいちばん近いもの（答えは上から1けたに丸めた数） */
  | { readonly kind: 'estimate'; readonly a: number; readonly b: number }
  /** 1 から limit までの、k の倍数の数 */
  | { readonly kind: 'multiples'; readonly limit: number; readonly k: number }
  /** 1 から limit までの、a でも b でも割り切れる数の数（a と b は互いに素） */
  | {
      readonly kind: 'multiplesBoth'
      readonly limit: number
      readonly a: number
      readonly b: number
    }
  /** ツルとカメがあわせて animals ひき、カメが turtles ひき。カメの数を聞く */
  | { readonly kind: 'craneTurtle'; readonly animals: number; readonly turtles: number }
  /** 子が childThen 才のとき親が子の times 倍。今の子は childThen − years 才 */
  | {
      readonly kind: 'age'
      readonly times: number
      readonly childThen: number
      readonly years: number
    }
  /** まわり (v1 + v2) × minutes m の池を、分速 v1・v2 で反対向きに歩く */
  | { readonly kind: 'meet'; readonly v1: number; readonly v2: number; readonly minutes: number }

/** ひらめき型の問題の種類（spec がひらめき型かの判定に使う。抜けがあれば型エラーになる） */
const PUZZLE_KINDS: Readonly<Record<PuzzleSpec['kind'], true>> = {
  seqStep: true,
  seqGrow: true,
  seqFib: true,
  seqDouble: true,
  seqSquare: true,
  powerTwo: true,
  repeatAdd: true,
  mul25x4: true,
  mul25: true,
  mul125x8: true,
  diffSquares: true,
  sumTo: true,
  mul99: true,
  weekday: true,
  clockHour: true,
  clockHalf: true,
  treeLine: true,
  treeCircle: true,
  cutLog: true,
  estimate: true,
  multiples: true,
  multiplesBoth: true,
  craneTurtle: true,
  age: true,
  meet: true,
}

export function isPuzzleSpec(spec: { readonly kind: string }): spec is PuzzleSpec {
  return Object.hasOwn(PUZZLE_KINDS, spec.kind)
}

/** 曜日の名前（0 = 日曜日） */
export const WEEKDAYS = [
  '{日曜日|にちようび}',
  '{月曜日|げつようび}',
  '{火曜日|かようび}',
  '{水曜日|すいようび}',
  '{木曜日|もくようび}',
  '{金曜日|きんようび}',
  '{土曜日|どようび}',
] as const
const DAYS_PER_WEEK = 7
/** 時計の1時間ぶんの角度・1周・半周 */
const DEGREES_PER_HOUR = 30
const FULL_TURN = 360
const HALF_TURN = 180
/** 30分で短い針が進む角度 */
const HALF_HOUR_HAND = 15
/** くふう計算の数 */
const HUNDRED = 100
const QUARTER = 25
const FOUR = 4
const EIGHTH = 125
const EIGHT = 8
const THOUSAND = 1000
const BASE = 10
/** ツル・カメの足の数 */
const CRANE_LEGS = 2
const TURTLE_LEGS = 4

/** 並びの項（first から、増え方を順に足す） */
function stepTerms(first: number, step: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => first + step * i)
}
function growTerms(first: number, gap: number, count: number): number[] {
  const terms = [first]
  for (let i = 1; i < count; i++) terms.push(at(terms, i - 1) + gap + i - 1)
  return terms
}
function fibTerms(a: number, b: number, count: number): number[] {
  const terms = [a, b]
  while (terms.length < count) terms.push(at(terms, terms.length - 2) + at(terms, terms.length - 1))
  return terms
}
function doubleTerms(first: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => first * 2 ** i)
}
function squareTerms(n: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => (n + i) * (n + i))
}

/** 見せる項の数（答えはその次の項） */
export const SHOWN_TERMS = {
  seqStep: 4,
  seqGrow: 5,
  seqFib: 6,
  seqDouble: 5,
  seqSquare: 4,
} as const

function last(values: readonly number[]): number {
  return at(values, values.length - 1)
}

/** 最後の差を、もう一度たした数（並びの罠） */
function lastStepAgain(terms: readonly number[]): number {
  return 2 * last(terms) - at(terms, terms.length - 2)
}

/** 上から1けたに丸める（8358 → 8000、441 → 400） */
export function roundToOneDigit(value: number): number {
  const place = BASE ** Math.floor(Math.log10(value))
  return Math.round(value / place) * place
}

/** 時計の2本の針の、小さいほうの角度 */
function smallAngle(degrees: number): number {
  const d = Math.abs(degrees) % FULL_TURN
  return Math.min(d, FULL_TURN - d)
}

/** 答え（曜日は 0〜6） */
export function puzzleAnswer(spec: PuzzleSpec): number {
  switch (spec.kind) {
    case 'seqStep':
      return spec.first + spec.step * (spec.nth - 1)
    case 'seqGrow':
      return last(growTerms(spec.first, spec.gap, SHOWN_TERMS.seqGrow + 1))
    case 'seqFib':
      return last(fibTerms(spec.a, spec.b, SHOWN_TERMS.seqFib + 1))
    case 'seqDouble':
      return last(doubleTerms(spec.first, SHOWN_TERMS.seqDouble + 1))
    case 'seqSquare':
      return last(squareTerms(spec.n, SHOWN_TERMS.seqSquare + 1))
    case 'powerTwo':
      return 2 ** spec.count
    case 'repeatAdd':
      return spec.base * spec.count
    case 'mul25x4':
      return QUARTER * FOUR * spec.k
    case 'mul25':
      return QUARTER * FOUR * spec.j
    case 'mul125x8':
      return EIGHTH * EIGHT * spec.k
    case 'diffSquares':
      return (spec.n - 1) * (spec.n + 1)
    case 'sumTo':
      return (spec.n * (spec.n + 1)) / 2
    case 'mul99':
      return spec.a * (HUNDRED - 1)
    case 'weekday':
      return (spec.today + spec.days) % DAYS_PER_WEEK
    case 'clockHour':
      return smallAngle(DEGREES_PER_HOUR * spec.hour)
    case 'clockHalf':
      return smallAngle(DEGREES_PER_HOUR * spec.hour + HALF_HOUR_HAND - HALF_TURN)
    case 'treeLine':
      return spec.spaces + 1
    case 'treeCircle':
      return spec.spaces
    case 'cutLog':
      return (spec.pieces - 1) * spec.seconds
    case 'estimate':
      return roundToOneDigit(spec.a * spec.b)
    case 'multiples':
      return Math.floor(spec.limit / spec.k)
    case 'multiplesBoth':
      return Math.floor(spec.limit / (spec.a * spec.b))
    case 'craneTurtle':
      return spec.turtles
    case 'age':
      return spec.years
    case 'meet':
      return spec.minutes
  }
}

/** 値を、その問題の表記にする */
export function formatPuzzleValue(spec: PuzzleSpec, value: number): string {
  return spec.kind === 'weekday' ? at(WEEKDAYS, value) : `${value}`
}

/** 子の今の年と、親の今の年 */
export function agesNow(spec: {
  readonly times: number
  readonly childThen: number
  readonly years: number
}): { readonly child: number; readonly parent: number } {
  return {
    child: spec.childThen - spec.years,
    parent: spec.times * spec.childThen - spec.years,
  }
}

/** 「本」の読みが「ぽん」になる、1の位の数（いっぽん・ろっぽん・はっぽん・じゅっぽん） */
const PON_DIGITS: readonly number[] = [0, 1, 6, 8]
/** 「本」の読みが「ぼん」になる、1の位の数（さんぼん） */
const BON_DIGIT = 3
/** 「日」を「か」と読む日数（ふつか〜とおか、じゅうよっか、はつか、にじゅうよっか） */
const KA_DAYS: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 20, 24]
/** 30 より大きい日数で、1の位が 4 なら「よっか」 */
const YOKKA_DIGIT = 4
const YOKKA_FROM = 30

/** 数のあとの「本」（読みを数に合わせる。数＋助数詞のルビ） */
export function honAfter(n: number): string {
  const d = n % BASE
  if (d === BON_DIGIT) return `${n}{本|ぼん}`
  return PON_DIGITS.includes(d) ? `${n}{本|ぽん}` : `${n}{本|ほん}`
}

/** 数のあとの「ひき」（いっぴき・さんびき・ろっぴき など。読みは本と同じ変わり方） */
export function hikiAfter(n: number): string {
  const d = n % BASE
  if (d === BON_DIGIT) return `${n}びき`
  return PON_DIGITS.includes(d) ? `${n}ぴき` : `${n}ひき`
}

/** 数のあとの「日後」（読みを数に合わせる） */
export function daysLaterAfter(n: number): string {
  const ka = KA_DAYS.includes(n) || (n > YOKKA_FROM && n % BASE === YOKKA_DIGIT)
  return ka ? `${n}{日後|かご}` : `${n}{日後|にちご}`
}

/** 2倍した整数を、0.5 きざみの表記にする（5 → "2.5"、4 → "2"） */
function formatHalves(doubled: number): string {
  return doubled % 2 === 0 ? `${doubled / 2}` : `${(doubled - 1) / 2}.5`
}

function list(values: readonly number[]): string {
  return values.join('、')
}

/** 問題文と解説（ふりがな記法。記法の外に漢字を残さない） */
export function renderPuzzle(spec: PuzzleSpec): SansuText {
  const x = puzzleAnswer(spec)
  const ask = '□に {入|はい}る {数|かず}は？'
  switch (spec.kind) {
    case 'seqStep': {
      const terms = stepTerms(spec.first, spec.step, SHOWN_TERMS.seqStep)
      return {
        text: `${list(terms)}、… と {同|おな}じだけ ふえる。${spec.nth}{番目|ばんめ}の {数|かず}は？`,
        explanation: `1{番目|ばんめ}から ${spec.nth - 1}{回|かい} ふえる。${spec.first} + ${spec.step} × ${spec.nth - 1} = ${x}`,
      }
    }
    case 'seqGrow': {
      const terms = growTerms(spec.first, spec.gap, SHOWN_TERMS.seqGrow)
      const nextGap = spec.gap + SHOWN_TERMS.seqGrow - 1
      return {
        text: `${list(terms)}、□　${ask}`,
        explanation: `ふえ{方|かた}が 1ずつ {大|おお}きく なる。${last(terms)} + ${nextGap} = ${x}`,
      }
    }
    case 'seqFib': {
      const terms = fibTerms(spec.a, spec.b, SHOWN_TERMS.seqFib)
      return {
        text: `${list(terms)}、□　${ask}`,
        explanation: `{前|まえ}の 2つを たした {数|かず}が {次|つぎ}に {来|く}る。${at(terms, terms.length - 2)} + ${last(terms)} = ${x}`,
      }
    }
    case 'seqDouble': {
      const terms = doubleTerms(spec.first, SHOWN_TERMS.seqDouble)
      return {
        text: `${list(terms)}、□　${ask}`,
        explanation: `2{倍|ばい}ずつ ふえて いる。${last(terms)} × 2 = ${x}`,
      }
    }
    case 'seqSquare': {
      const terms = squareTerms(spec.n, SHOWN_TERMS.seqSquare)
      const m = spec.n + SHOWN_TERMS.seqSquare
      return {
        text: `${list(terms)}、□　${ask}`,
        explanation: `{同|おな}じ {数|かず}どうしの かけ{算|ざん}（${spec.n} × ${spec.n} から）。${m} × ${m} = ${x}`,
      }
    }
    case 'powerTwo':
      return {
        text: `1を 2{倍|ばい}、また 2{倍|ばい}…と ${spec.count}{回|かい} くり{返|かえ}すと いくつ？`,
        explanation: `2、4、8、16…と ${spec.count}{回|かい} 2{倍|ばい}すると ${x}`,
      }
    case 'repeatAdd': {
      const terms = Array.from({ length: spec.count }, () => spec.base)
      const short = HUNDRED - spec.base
      return {
        text: `${terms.join(' + ')} は いくつ？`,
        explanation: `100 × ${spec.count} = ${HUNDRED * spec.count} から、${short * spec.count} {引|ひ}いて ${x}`,
      }
    }
    case 'mul25x4':
      return {
        text: `25 × ${spec.k} × 4 は いくつ？`,
        explanation: `25 × 4 = 100 を {先|さき}に。100 × ${spec.k} = ${x}`,
      }
    case 'mul25':
      return {
        text: `25 × ${FOUR * spec.j} は いくつ？`,
        explanation: `${FOUR * spec.j} = 4 × ${spec.j}。25 × 4 = 100 だから、100 × ${spec.j} = ${x}`,
      }
    case 'mul125x8':
      return {
        text: `125 × ${spec.k} × 8 は いくつ？`,
        explanation: `125 × 8 = 1000 を {先|さき}に。1000 × ${spec.k} = ${x}`,
      }
    case 'diffSquares':
      return {
        text: `${spec.n - 1} × ${spec.n + 1} は いくつ？`,
        explanation: `${spec.n} × ${spec.n} = ${spec.n * spec.n} より 1 {小|ちい}さい。${x}`,
      }
    case 'sumTo':
      return {
        text: `1から ${spec.n}まで、ぜんぶ たすと いくつ？`,
        explanation: `1 + ${spec.n}、2 + ${spec.n - 1}…と ${spec.n + 1}の {組|くみ}が ${spec.n / 2}{個|こ}。${spec.n + 1} × ${spec.n / 2} = ${x}`,
      }
    case 'mul99':
      return {
        text: `${spec.a} × 99 は いくつ？`,
        explanation: `${spec.a} × 100 = ${spec.a * HUNDRED} から ${spec.a}を {引|ひ}いて ${x}`,
      }
    case 'weekday': {
      const rest = spec.days % DAYS_PER_WEEK
      return {
        text: `{今日|きょう}は ${at(WEEKDAYS, spec.today)}。${daysLaterAfter(spec.days)}は {何曜日|なんようび}？`,
        explanation: `1{週間|しゅうかん}ごとに {同|おな}じ {曜日|ようび}。${spec.days} ÷ 7 の あまりは ${rest}。${rest === 0 ? '{同|おな}じ {曜日|ようび}の' : `${rest}つ すすめて`} ${formatPuzzleValue(spec, x)}`,
      }
    }
    case 'clockHour':
      return {
        text: `${spec.hour}{時|じ}ちょうど。{時計|とけい}の 2{本|ほん}の {針|はり}の {間|あいだ}の {小|ちい}さいほうの {角度|かくど}は {何度|なんど}？`,
        explanation: `{数字|すうじ} 1つぶんは 360 ÷ 12 = 30{度|ど}。30 × ${x / DEGREES_PER_HOUR} = ${x}{度|ど}`,
      }
    case 'clockHalf':
      return {
        text: `${spec.hour}{時|じ}30{分|ぷん}。{時計|とけい}の 2{本|ほん}の {針|はり}の {間|あいだ}の {小|ちい}さいほうの {角度|かくど}は {何度|なんど}？`,
        explanation: `{長|なが}い {針|はり}は 6、{短|みじか}い {針|はり}は ${spec.hour}と ${spec.hour + 1}の まん{中|なか}。30 × ${formatHalves((2 * x) / DEGREES_PER_HOUR)} = ${x}{度|ど}`,
      }
    case 'treeLine':
      return {
        text: `${spec.gap * spec.spaces}mの {道|みち}に ${spec.gap}mおきに {木|き}を {植|う}える。{両|りょう}はしにも {植|う}えると {何本|なんぼん}？`,
        explanation: `{間|あいだ}は ${spec.gap * spec.spaces} ÷ ${spec.gap} = ${spec.spaces}。{木|き}は {間|あいだ}より 1{本|ぽん} {多|おお}くて ${honAfter(x)}`,
      }
    case 'treeCircle':
      return {
        text: `まわりが ${spec.gap * spec.spaces}mの まるい {池|いけ}に、${spec.gap}mおきに {木|き}を {植|う}える。{何本|なんぼん}？`,
        explanation: `まるいと はしが ないので、{木|き}は {間|あいだ}と {同|おな}じ ${spec.gap * spec.spaces} ÷ ${spec.gap} = ${honAfter(x)}`,
      }
    case 'cutLog':
      return {
        text: `1{回|かい} ${spec.seconds}{秒|びょう}で {切|き}れる {丸太|まるた}を、${spec.pieces}つに {切|き}り{分|わ}けると {何秒|なんびょう}？`,
        explanation: `${spec.pieces}つに {分|わ}けるには ${spec.pieces - 1}{回|かい} {切|き}る。${spec.pieces - 1} × ${spec.seconds} = ${x}`,
      }
    case 'estimate':
      return {
        text: `${spec.a} × ${spec.b} に いちばん {近|ちか}いのは？`,
        explanation: `${spec.a} × ${spec.b} = ${spec.a * spec.b}。いちばん {近|ちか}いのは ${x}`,
      }
    case 'multiples':
      return {
        text: `1から ${spec.limit}までに、${spec.k}の {倍数|ばいすう}は いくつ ある？`,
        explanation: `${spec.limit} ÷ ${spec.k} = ${x} あまり ${spec.limit % spec.k}。だから ${x}{個|こ}`,
      }
    case 'multiplesBoth': {
      const ab = spec.a * spec.b
      return {
        text: `1から ${spec.limit}までで、${spec.a}でも ${spec.b}でも {割|わ}り{切|き}れる {数|かず}は いくつ？`,
        explanation: `${spec.a}でも ${spec.b}でも {割|わ}り{切|き}れるのは ${ab}の {倍数|ばいすう}。${spec.limit} ÷ ${ab} で ${x}{個|こ}`,
      }
    }
    case 'craneTurtle': {
      const legs = CRANE_LEGS * spec.animals + (TURTLE_LEGS - CRANE_LEGS) * spec.turtles
      const extra = legs - CRANE_LEGS * spec.animals
      return {
        text: `ツルと カメが あわせて ${hikiAfter(spec.animals)}、{足|あし}は ぜんぶで ${honAfter(legs)}。カメは {何|なん}びき？`,
        explanation: `みんな ツルなら ${honAfter(CRANE_LEGS * spec.animals)}。{多|おお}い ${honAfter(extra)}は カメの ぶん。${extra} ÷ 2 = ${x}`,
      }
    }
    case 'age': {
      const now = agesNow(spec)
      return {
        text: `{親|おや}は ${now.parent}{才|さい}、{子|こ}は ${now.child}{才|さい}。{親|おや}が {子|こ}の ${spec.times}{倍|ばい}に なるのは {何年後|なんねんご}？`,
        explanation: `{年|とし}の {差|さ}は ずっと ${now.parent - now.child}。{子|こ}が ${spec.childThen}{才|さい}の とき ${spec.times}{倍|ばい}。${spec.childThen} − ${now.child} = ${x}`,
      }
    }
    case 'meet': {
      const around = (spec.v1 + spec.v2) * spec.minutes
      return {
        text: `まわり ${around}mの {池|いけ}を、ふたりが {反対|はんたい}{向|む}きに {分速|ふんそく} ${spec.v1}mと ${spec.v2}mで {歩|ある}く。{何分後|なんぷんご}に {会|あ}う？`,
        explanation: `1{分|ぷん}で あわせて ${spec.v1 + spec.v2}m {近|ちか}づく。${around} ÷ ${spec.v1 + spec.v2} = ${x}`,
      }
    }
  }
}

/** 考え方のまちがい（罠）。使える限り、まちがいの選択肢に先に入れる */
export function puzzleTraps(spec: PuzzleSpec): number[] {
  const x = puzzleAnswer(spec)
  switch (spec.kind) {
    case 'seqStep':
      // ふえる回数を nth 回と数える（植木算と同じ まちがい）
      return [x + spec.step]
    case 'seqGrow':
      // ふえ方を大きくし忘れる
      return [x - 1]
    case 'seqFib':
      // 最後の差を、もう一度たす
      return [lastStepAgain(fibTerms(spec.a, spec.b, SHOWN_TERMS.seqFib))]
    case 'seqDouble':
      return [x - x / 4]
    case 'seqSquare':
      return [lastStepAgain(squareTerms(spec.n, SHOWN_TERMS.seqSquare))]
    case 'powerTwo':
      return [x / 2]
    case 'repeatAdd':
      return [HUNDRED * spec.count]
    case 'mul25x4':
    case 'mul25':
      return [x / BASE]
    case 'mul125x8':
      return [x / BASE]
    case 'diffSquares':
      return [x + 1]
    case 'sumTo':
      return [spec.n * spec.n]
    case 'mul99':
      return [spec.a * HUNDRED - 1]
    case 'weekday':
      return []
    case 'clockHour':
      return [FULL_TURN - x]
    case 'clockHalf':
      // 短い針が動くのを忘れる
      return [smallAngle(DEGREES_PER_HOUR * spec.hour - HALF_TURN)]
    case 'treeLine':
      return [spec.spaces]
    case 'treeCircle':
      return [spec.spaces + 1]
    case 'cutLog':
      return [spec.pieces * spec.seconds]
    case 'estimate':
      return []
    case 'multiples':
      return [x + 1]
    case 'multiplesBoth':
      return [Math.floor(spec.limit / spec.a) + Math.floor(spec.limit / spec.b)]
    case 'craneTurtle':
      return [spec.animals - spec.turtles]
    case 'age':
      return [spec.childThen]
    case 'meet':
      return [
        spec.v1 > spec.v2 ? ((spec.v1 + spec.v2) * spec.minutes) / (spec.v1 - spec.v2) : x + 1,
      ]
  }
}

/** 罠のほかの候補（答えに近い数など。選ぶ側で不正な値を除く） */
function puzzleCandidates(spec: PuzzleSpec): number[] {
  const x = puzzleAnswer(spec)
  const near = [x + 1, x - 1, x + 2, x - 2, x + 3, x - 3]
  switch (spec.kind) {
    case 'clockHour':
    case 'clockHalf':
      // 15度きざみで、0〜180度の角度だけ
      return [1, 2, 3, 4]
        .flatMap((i) => [x + HALF_HOUR_HAND * i, x - HALF_HOUR_HAND * i])
        .filter((v) => v <= HALF_TURN)
    case 'repeatAdd':
    case 'mul99':
    case 'diffSquares':
    case 'sumTo':
      return [...near, x + BASE, x - BASE, x + HUNDRED, x - HUNDRED]
    case 'mul25x4':
    case 'mul25':
      return [x + QUARTER, x - QUARTER, x + HUNDRED, x - HUNDRED, x * BASE]
    case 'mul125x8':
      return [x + EIGHTH, x - EIGHTH, x + THOUSAND, x - THOUSAND, x * BASE]
    case 'powerTwo':
    case 'seqDouble':
      return [x * 2, x / 2, x / 4, x + 2, x - 2, x + 4, x - 4]
    case 'cutLog':
      return [...near, x - spec.seconds, x + 2 * spec.seconds]
    default:
      return near
  }
}

/**
 * 見積もりの選択肢：正解を 10倍ずつ変えた4つ（正解が何番目に小さいかは乱数で。整数になる並びだけ使う）
 */
function pickEstimateWrong(rng: RngState, x: number): RngResult<readonly [number, number, number]> {
  const below = [0, 1, 2, 3].filter((k) => x % BASE ** k === 0)
  const [index, next] = nextInt(rng, 0, below.length - 1)
  const k = at(below, index)
  const values = [0, 1, 2, 3].map((i) => (x * BASE ** i) / BASE ** k).filter((v) => v !== x)
  return [[at(values, 0), at(values, 1), at(values, 2)], next]
}

/** まちがいの選択肢を3つ（表記にしたもの） */
export function pickWrongPuzzle(
  rng: RngState,
  spec: PuzzleSpec,
  maxRetries: number,
): RngResult<readonly [string, string, string]> {
  const x = puzzleAnswer(spec)
  if (spec.kind === 'weekday') {
    // 1日・2日ずれた曜日。前後どちらにずらすかは乱数で（向きの偏りを手がかりにしない）
    const [sign, next] = nextInt(rng, 0, 1)
    const shifts = sign === 0 ? [1, -1, 2] : [-1, 1, -2]
    const days = shifts.map((s) => (x + s + DAYS_PER_WEEK) % DAYS_PER_WEEK)
    return [[at(WEEKDAYS, at(days, 0)), at(WEEKDAYS, at(days, 1)), at(WEEKDAYS, at(days, 2))], next]
  }
  if (spec.kind === 'estimate') {
    const [[a, b, c], next] = pickEstimateWrong(rng, x)
    return [[`${a}`, `${b}`, `${c}`], next]
  }
  const [wrong, next] = pickWrongNumbers(
    rng,
    x,
    puzzleCandidates(spec),
    puzzleTraps(spec),
    maxRetries,
  )
  return [[`${wrong[0]}`, `${wrong[1]}`, `${wrong[2]}`], next]
}
