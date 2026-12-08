// さんすうの生成器のテスト（design.md 5.4・10章、M2 の C9）。
// 答えは、生成器のコード（answerOf）ではなく、このテストの中で spec から別に計算して確かめる。

import { describe, expect, it } from 'vitest'
import { checkQuestion } from '../../data/checkQuestion.ts'
import { QuestionSchema } from '../../data/schema.ts'
import { BALANCE } from '../balance.ts'
import { seedRng } from '../random.ts'
import { STARS, type Stars } from '../types.ts'
import { generateSansu, isGeneratedQuestionId } from './index.ts'
import {
  addWithoutCarry,
  mistakeCandidates,
  multiplyWithoutCarry,
  pickWrongValues,
  subtractWithoutBorrow,
} from './mistakes.ts'
import type { SansuSpec } from './spec.ts'

/** spec から期待する答えの表記を、文字列の小数計算で求める（生成器と別の計算） */
function expectedAnswer(spec: SansuSpec): string {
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
  }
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
        // 負の数や、誤差のある小数（0.30000000000000004 など）がない
        expect(choice).toMatch(/^\d+(\.\d)?$/)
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
      const { question, next } = generateSansu(rng, stars, BALANCE)
      rng = next
      const x = Number(question.correct)
      const wrong = question.wrong.map(Number)
      const step =
        question.correct.includes('.') || wrong.some((w) => !Number.isInteger(w)) ? 0.1 : 1
      // 正解をはさんで同じだけ離れた2つ（x − 1 と x + 1、x − 10 と x + 10 など）がない
      for (const w of wrong) {
        expect(wrong.some((v) => Math.abs(v - (2 * x - w)) < step / 2)).toBe(false)
      }
      const rank = wrong.filter((w) => w < x).length
      ranks[rank] = (ranks[rank] ?? 0) + 1
    }
    for (const count of ranks) {
      expect(count / N).toBeGreaterThanOrEqual(0.15)
      expect(count / N).toBeLessThanOrEqual(0.35)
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

  it('同じシードなら同じ問題', () => {
    expect(generateSansu(seedRng(5), 3, BALANCE)).toEqual(generateSansu(seedRng(5), 3, BALANCE))
  })
})
