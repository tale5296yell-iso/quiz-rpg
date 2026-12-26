// さんすうの生成器のテスト（design.md 5.4・10章、M2 の C9）。
// 答えは、生成器のコード（answerOf）ではなく、このテストの中で spec から別に計算して確かめる。

import { describe, expect, it } from 'vitest'
import { checkQuestion } from '../../data/checkQuestion.ts'
import { QuestionSchema } from '../../data/schema.ts'
import { BALANCE } from '../balance.ts'
import { seedRng } from '../random.ts'
import { STARS, type Stars } from '../types.ts'
import type { AnySansuSpec, PuzzleSpec } from './index.ts'
import { generateSansu, isGeneratedQuestionId } from './index.ts'
import {
  addWithoutCarry,
  mistakeCandidates,
  multiplyWithoutCarry,
  pickWrongValues,
  subtractWithoutBorrow,
} from './mistakes.ts'
import { daysLaterAfter, hikiAfter, honAfter, isPuzzleSpec, puzzleTraps } from './puzzle.ts'

/** spec から期待する答えの表記を、文字列の小数計算で求める（生成器と別の計算） */
function expectedAnswer(spec: AnySansuSpec): string {
  const decimal = (tenths: number) => {
    const s = String(tenths).padStart(2, '0')
    const whole = String(Number(s.slice(0, -1)))
    const frac = s.slice(-1)
    return frac === '0' ? whole : `${whole}.${frac}`
  }
  switch (spec.kind) {
    case 'add':
      return String(spec.a + spec.b)
    case 'sub':
      return String(spec.a - spec.b)
    case 'mul':
      return String(spec.a * spec.b)
    case 'div': {
      // 割り切れることも確かめる
      expect(spec.a % spec.b).toBe(0)
      return String(spec.a / spec.b)
    }
    case 'decimalAdd':
      return decimal(spec.a + spec.b)
    case 'decimalSub':
      return decimal(spec.a - spec.b)
    case 'area':
      return String(spec.width * spec.height)
    case 'discount': {
      const off = (spec.price / 100) * spec.percent
      return String(spec.price - off)
    }
    case 'distance':
      return String(spec.speed * spec.hours)
    case 'speed':
      return String(spec.distance / spec.hours)
    case 'change':
      return String(spec.paid - spec.price * spec.count)
    case 'mulLarge':
      return String(spec.a * spec.b)
    case 'subLarge':
      return String(spec.a - spec.b)
    case 'decimalMul':
      return decimal(spec.a * spec.b)
    case 'discountTwice': {
      const first = spec.price - (spec.price / 100) * spec.p1
      return String(first - (first / 100) * spec.p2)
    }
    case 'kmhToMps':
      return String((spec.kmh * 1000) / 3600)
    case 'average': {
      expect(spec.values).toHaveLength(4)
      const total = spec.values.reduce((s, v) => s + v, 0)
      expect(total % 4).toBe(0)
      return String(total / 4)
    }
    case 'fractionAdd': {
      // 小さい分母から順に、答えになる分数を探す（生成器とは別の計算）
      const value = spec.n1 / spec.d1 + spec.n2 / spec.d2
      for (let d = 2; d <= spec.d1 * spec.d2; d++) {
        const n = Math.round(value * d)
        if (Math.abs(n / d - value) < 1e-9) return `${n}/${d}`
      }
      throw new Error('分数の答えが見つからない')
    }
    default:
      return expectedPuzzleAnswer(spec)
  }
}

const WEEKDAY_NAMES = ['日', '月', '火', '水', '木', '金', '土']

/** ひらめき型の答え。数え上げ・別の式で求める（生成器と別の計算） */
function expectedPuzzleAnswer(spec: PuzzleSpec): string {
  const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
  const angle = (minuteHandDeg: number, hourHandDeg: number) => {
    const d = Math.abs(minuteHandDeg - hourHandDeg)
    return String(Math.min(d, 360 - d))
  }
  switch (spec.kind) {
    case 'seqStep':
      return String(spec.first + (spec.nth - 1) * spec.step)
    case 'seqGrow': {
      // 1, 2, 4, 7, 11 の次（差は gap, gap+1, …）
      let v = spec.first
      for (let i = 0; i < 5; i++) v += spec.gap + i
      return String(v)
    }
    case 'seqFib': {
      const t = [spec.a, spec.b]
      for (let i = 2; i < 7; i++) t.push((t[i - 2] ?? 0) + (t[i - 1] ?? 0))
      return String(t[6])
    }
    case 'seqDouble':
      return String(spec.first * 32)
    case 'seqSquare':
      return String((spec.n + 4) ** 2)
    case 'powerTwo':
      return String(range(spec.count).reduce((v) => v * 2, 1))
    case 'repeatAdd':
      return String(range(spec.count).reduce((v) => v + spec.base, 0))
    case 'mul25x4':
      return String(25 * spec.k * 4)
    case 'mul25':
      return String(25 * 4 * spec.j)
    case 'mul125x8':
      return String(125 * spec.k * 8)
    case 'diffSquares':
      return String((spec.n - 1) * (spec.n + 1))
    case 'sumTo':
      return String(range(spec.n).reduce((s, v) => s + v, 0))
    case 'mul99':
      return String(spec.a * 99)
    case 'weekday': {
      const name = WEEKDAY_NAMES[(spec.today + spec.days) % 7]
      return `{${name}曜日|${{ 日: 'にち', 月: 'げつ', 火: 'か', 水: 'すい', 木: 'もく', 金: 'きん', 土: 'ど' }[name ?? '日']}ようび}`
    }
    case 'clockHour':
      return angle(0, (spec.hour % 12) * 30)
    case 'clockHalf':
      return angle(180, (spec.hour % 12) * 30 + 15)
    case 'treeLine': {
      // 0m から道のはしまで、gap おきの位置を数える
      const length = spec.gap * spec.spaces
      let count = 0
      for (let p = 0; p <= length; p += spec.gap) count++
      return String(count)
    }
    case 'treeCircle':
      return String((spec.gap * spec.spaces) / spec.gap)
    case 'cutLog':
      return String((spec.pieces - 1) * spec.seconds)
    case 'estimate': {
      // 選択肢の中で、本当の積にいちばん近いものを選ぶ（解く人と同じやり方）
      const product = spec.a * spec.b
      const digits = String(product).length - 1
      const rounded = Math.round(product / 10 ** digits) * 10 ** digits
      return String(rounded)
    }
    case 'multiples':
      return String(range(spec.limit).filter((v) => v % spec.k === 0).length)
    case 'multiplesBoth':
      return String(range(spec.limit).filter((v) => v % spec.a === 0 && v % spec.b === 0).length)
    case 'craneTurtle': {
      // カメの数を 0 から順に試す
      const legs = 2 * (spec.animals - spec.turtles) + 4 * spec.turtles
      const t = range(spec.animals).find((c) => 2 * (spec.animals - c) + 4 * c === legs)
      return String(t)
    }
    case 'age': {
      const child = spec.childThen - spec.years
      const parent = spec.times * spec.childThen - spec.years
      const y = range(60).find((n) => parent + n === spec.times * (child + n))
      return String(y)
    }
    case 'meet': {
      const around = (spec.v1 + spec.v2) * spec.minutes
      const m = range(60).find((n) => (spec.v1 + spec.v2) * n >= around)
      return String(m)
    }
  }
}

/** 選択肢の値（分数は小数に直す） */
function choiceValue(choice: string): number {
  const [n, d] = choice.split('/').map(Number)
  return d === undefined ? Number(n) : Number(n) / d
}

const N = 10_000

describe.each(STARS)('★%i の生成器（1万件）', (stars: Stars) => {
  it('答えが正しく、選択肢が重複せず、負の数がなく、検査を通る', () => {
    let rng = seedRng(stars * 1000 + 7)
    const kinds = new Set<string>()
    for (let i = 0; i < N; i++) {
      const { question, spec, next } = generateSansu(rng, stars, BALANCE)
      rng = next
      kinds.add(spec.kind)
      expect(question.correct).toBe(expectedAnswer(spec))
      const choices = [question.correct, ...question.wrong]
      expect(new Set(choices).size).toBe(4)
      for (const choice of choices) {
        // 負の数や、誤差のある小数（0.30000000000000004 など）がない（曜日の問題は曜日の名前）
        expect(choice).toMatch(/^\d+(\.\d)?$|^\d+\/\d+$|^\{.曜日\|.+ようび\}$/)
      }
      expect(question.stars).toBe(stars)
      expect(question.genre).toBe('sansu')
      expect(isGeneratedQuestionId(question.id)).toBe(true)
      expect(QuestionSchema.safeParse(question).success).toBe(true)
      expect(checkQuestion(question, BALANCE)).toEqual([])
    }
    expect(kinds.size).toBeGreaterThan(1)
  })

  it('計算しなくても当たる手がかりがない（正解の大きさの順位が偏らない、真ん中が正解の並びを作らない）', () => {
    let rng = seedRng(stars * 1000 + 11)
    const ranks = [0, 0, 0, 0]
    for (let i = 0; i < N; i++) {
      const { question, spec, next } = generateSansu(rng, stars, BALANCE)
      rng = next
      // 曜日は大きさの順がない
      if (spec.kind === 'weekday') continue
      const x = choiceValue(question.correct)
      const wrong = question.wrong.map(choiceValue)
      const isFraction = question.correct.includes('/')
      const step =
        question.correct.includes('.') || wrong.some((w) => !Number.isInteger(w)) ? 0.1 : 1
      // 正解をはさんで同じだけ離れた2つ（x − 1 と x + 1、x − 10 と x + 10 など）がない
      if (!isFraction) {
        for (const w of wrong) {
          expect(wrong.some((v) => Math.abs(v - (2 * x - w)) < step / 2)).toBe(false)
        }
      }
      const rank = wrong.filter((w) => w < x).length
      ranks[rank] = (ranks[rank] ?? 0) + 1
    }
    const counted = ranks.reduce((s, v) => s + v, 0)
    for (const count of ranks) {
      expect(count / counted).toBeGreaterThanOrEqual(0.15)
      expect(count / counted).toBeLessThanOrEqual(0.35)
    }
  })
})

describe('★3 は★2 と重ならない（2026-12-13、「6 ÷ 2」が★3で出た指摘）', () => {
  it('わり算は商が 12〜19、かけ算は くり上がりのある 2桁 × 1桁、並びは8番目以降、曜日は15日後以降', () => {
    let rng = seedRng(3013)
    for (let i = 0; i < N; i++) {
      const { question, spec, next } = generateSansu(rng, 3, BALANCE)
      rng = next
      if (spec.kind === 'div') {
        expect(spec.b).toBeGreaterThanOrEqual(3)
        expect(spec.a / spec.b).toBeGreaterThanOrEqual(12)
        expect(spec.a / spec.b).toBeLessThanOrEqual(19)
        // わる数や3桁の数など、桁の数だけで外せる選択肢がない
        for (const w of question.wrong) expect(w).toHaveLength(2)
      }
      if (spec.kind === 'mul') {
        expect(spec.a).toBeGreaterThanOrEqual(12)
        expect(spec.a % 10).not.toBe(0)
        expect(spec.a % 11).not.toBe(0)
        expect(spec.b).toBeGreaterThanOrEqual(3)
        expect((spec.a % 10) * spec.b).toBeGreaterThanOrEqual(10)
        expect(question.wrong).not.toContain(String(spec.a + spec.b))
      }
      if (spec.kind === 'seqStep') expect(spec.nth).toBeGreaterThanOrEqual(8)
      if (spec.kind === 'weekday') expect(spec.days).toBeGreaterThanOrEqual(15)
    }
  })
})

describe('計算ミスの道具', () => {
  it('繰り上がり・繰り下がりを忘れた計算', () => {
    expect(addWithoutCarry(27, 15)).toBe(32)
    expect(addWithoutCarry(95, 7)).toBe(92)
    expect(subtractWithoutBorrow(42, 15)).toBe(33)
    expect(multiplyWithoutCarry(87, 9)).toBe(723)
    expect(multiplyWithoutCarry(25, 4)).toBe(80)
  })

  it('1桁の答えに ±10 を使わず、2桁の足し算に「かけてしまう」を使わない', () => {
    expect(mistakeCandidates({ kind: 'add', a: 3, b: 4 })).not.toContain(17)
    expect(mistakeCandidates({ kind: 'add', a: 3, b: 4 })).toContain(12)
    expect(mistakeCandidates({ kind: 'add', a: 45, b: 67 })).not.toContain(45 * 67)
    expect(mistakeCandidates({ kind: 'mul', a: 87, b: 9 })).toContain(723)
  })

  it('候補が足りなければ「正解 ± k」で埋める（作り直しの上限を0にしても止まらない）', () => {
    const [wrong] = pickWrongValues(seedRng(1), { kind: 'add', a: 1, b: 1 }, 0)
    // 1 + 1 = 2。候補から選ばないので、正解 ± k（0 か 4 以上）だけで埋まる
    expect(new Set(wrong).size).toBe(3)
    for (const w of wrong) expect(w === 0 || w >= 4).toBe(true)
  })

  it('ひらめき型は、考え方のまちがい（罠）がたいてい選択肢に入る', () => {
    const counts = new Map<string, { readonly total: number; readonly withTrap: number }>()
    for (const stars of [3, 4, 5] as const) {
      let rng = seedRng(stars * 31)
      for (let i = 0; i < 6000; i++) {
        const { question, spec, next } = generateSansu(rng, stars, BALANCE)
        rng = next
        if (!isPuzzleSpec(spec)) continue
        const traps = puzzleTraps(spec).filter((t) => Number.isInteger(t) && t >= 0)
        if (traps.length === 0) continue
        const has = traps.some((t) => question.wrong.includes(String(t)))
        const c = counts.get(spec.kind) ?? { total: 0, withTrap: 0 }
        counts.set(spec.kind, { total: c.total + 1, withTrap: c.withTrap + (has ? 1 : 0) })
      }
    }
    expect(counts.size).toBeGreaterThan(15)
    for (const [kind, c] of counts) {
      // 罠の向きが正解の順位の手がかりにならないよう、いつもは入れない（mistakes.ts）。それでも半分以上は入る
      expect(c.withTrap / c.total, kind).toBeGreaterThanOrEqual(0.5)
    }
  })

  it('数＋「本」「日後」のルビは、数に合わせて読みを変える', () => {
    expect(honAfter(3)).toBe('3{本|ぼん}')
    expect(honAfter(6)).toBe('6{本|ぽん}')
    expect(honAfter(8)).toBe('8{本|ぽん}')
    expect(honAfter(10)).toBe('10{本|ぽん}')
    expect(honAfter(12)).toBe('12{本|ほん}')
    expect(honAfter(23)).toBe('23{本|ぼん}')
    expect(hikiAfter(6)).toBe('6ぴき')
    expect(hikiAfter(3)).toBe('3びき')
    expect(hikiAfter(5)).toBe('5ひき')
    expect(daysLaterAfter(8)).toBe('8{日後|かご}')
    expect(daysLaterAfter(11)).toBe('11{日後|にちご}')
    expect(daysLaterAfter(14)).toBe('14{日後|かご}')
    expect(daysLaterAfter(20)).toBe('20{日後|かご}')
    expect(daysLaterAfter(34)).toBe('34{日後|かご}')
    expect(daysLaterAfter(100)).toBe('100{日後|にちご}')
  })

  it('同じシードなら同じ問題', () => {
    expect(generateSansu(seedRng(5), 3, BALANCE)).toEqual(generateSansu(seedRng(5), 3, BALANCE))
  })
})

it('★1は従来の126式と、十の位を動かさない90式を出せる', () => {
  let rng = seedRng(165)
  const formulas = new Set<string>()
  for (let i = 0; i < N; i++) {
    const { spec, next } = generateSansu(rng, 1, BALANCE)
    rng = next
    if (spec.kind !== 'add' && spec.kind !== 'sub') throw new Error(spec.kind)
    if (spec.a >= 10) {
      const answer = Number(expectedAnswer(spec))
      expect(answer).toBeGreaterThanOrEqual(10)
      expect(answer).toBeLessThanOrEqual(19)
    }
    formulas.add(`${spec.a}:${spec.kind}:${spec.b}`)
  }
  expect(formulas.size).toBe(216)
})
