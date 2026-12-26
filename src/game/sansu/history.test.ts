import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  fresh,
  runOf,
  tryAct,
  veteran,
} from '../../../tests/fixtures/play.ts'
import { type Save, SaveSchema } from '../../data/saveSchema.ts'
import type { Question } from '../../data/schema.ts'
import { shuffleChoices } from '../questionPicker.ts'
import { STARS } from '../types.ts'
import { recordSansuAnswer, sansuHistory } from './history.ts'
import { generateSansu } from './index.ts'

// ジャンルの候補に必ずさんすうが入る。
const source = fixtureContext('sparse')
const ctx = {
  ...source,
  index: {
    ...source.index,
    availableGenres: source.index.availableGenres.filter(
      (genre) => genre === 'sansu' || genre === 'ikimono',
    ),
  },
}
const roundTrip = (save: Save) => SaveSchema.parse(JSON.parse(JSON.stringify(save)))

function record(save: Save, q: Question, correct = true): Save {
  return { ...save, questions: recordSansuAnswer(save.questions, q, correct, ctx) }
}

describe('さんすうの回答記録', () => {
  it.each([false, true])('回答した一問だけを数える（知恵比べ：%s）', (tutorial) => {
    const initial = enter(tutorial ? fresh() : veteran(), ctx, 1)
    expect(battleOf(initial).isTutorial).toBe(tutorial)
    const asked = choose(initial, ctx, 'sansu')
    const { question } = battleOf(asked).current ?? {}
    if (!question) throw new Error('出題されていません')
    expect(sansuHistory(asked, ctx)).toEqual([])
    expect(asked.questions).toEqual(initial.questions)
    expect(runOf(asked).recentQuestionIds).toEqual([])
    expect(tryAct(asked, { type: 'answer', choice: '無効' }, ctx)).toBe(asked)
    for (const correct of [true, false]) {
      const answered = (correct ? answerRight : answerWrong)(roundTrip(asked), ctx)
      expect(sansuHistory(roundTrip(answered), ctx)).toEqual([
        { question, shown: 1, correct: Number(correct) },
      ])
      expect(answered.questions.seenIds).toEqual([])
      expect(tryAct(answered, { type: 'answer', choice: question.correct }, ctx)).toBe(answered)
    }
  })

  it('べつのみちで替えた後の式だけ残す。乱数は生成と選択肢の並べ替えの分だけ進む', () => {
    const base = veteran()
    const save = { ...base, progress: { ...base.progress, clearedAreaIds: ['a', 'b', 'c', 'd'] } }
    const asked = choose(enter(save, ctx), ctx, 'sansu')
    const before = battleOf(asked).current
    if (!before) throw new Error('出題されていません')
    const swapped = act(asked, { type: 'castSpell', spell: 'betsunomichi' }, ctx)
    expect(swapped.questions).toEqual(save.questions)
    const { question, next } = generateSansu(
      runOf(asked).rngState,
      before.question.stars,
      ctx.balance,
    )
    expect(question.text).not.toBe(before.question.text)
    const [order, rng] = shuffleChoices(next, question)
    expect(runOf(swapped).rngState).toBe(rng)
    expect(battleOf(swapped).current?.choiceOrder).toEqual(order)
    const answered = answerWrong(swapped, ctx)
    expect(sansuHistory(answered, ctx)).toEqual([{ question, shown: 1, correct: 0 }])
  })

  it('違うシードで同じ式に答えても一つにまとめ、最後に答えた順で並べる', () => {
    const a = generateSansu(6, 1, ctx.balance).question
    const b = generateSansu(1, 2, ctx.balance).question
    const again = generateSansu(12, 1, ctx.balance).question
    expect(a.text).toBe(again.text)
    expect(a.id).not.toBe(again.id)
    const first = record(record(fresh(), a), b)
    const last = record(first, again, false)
    expect(sansuHistory(first, ctx).map((row) => row.question)).toEqual([b, a])
    expect(sansuHistory(roundTrip(last), ctx)).toEqual([
      { question: again, shown: 2, correct: 1 },
      { question: b, shown: 1, correct: 1 },
    ])
  })

  it('★ごとの式・分数・ひらめき問題を保存後も再現する', () => {
    const kinds = new Set<string>()
    for (const stars of STARS) {
      for (let seed = 0; seed < 50; seed++) {
        const { question, spec } = generateSansu(seed, stars, ctx.balance)
        kinds.add(spec.kind)
        expect(sansuHistory(roundTrip(record(fresh(), question)), ctx)[0]?.question).toEqual(
          question,
        )
      }
    }
    expect(kinds).toContain('fractionAdd')
    expect(kinds).toContain('weekday')
  })

  it('新しい200種類を残し、再回答した式と手作り問題の記録を保つ', () => {
    const handmade = { shown: 12, correct: 9 }
    let save: Save = {
      ...fresh(),
      questions: { seenIds: ['rika-0001'], stats: { 'rika-0001': handmade } },
    }
    const distinct = new Map<string, Question>()
    for (let seed = 0; seed < 500 && distinct.size < 201; seed++) {
      const { question } = generateSansu(seed, 2, ctx.balance)
      distinct.set(question.text, question)
    }
    const [first, second, ...rest] = [...distinct.values()]
    if (!first || !second || rest.length !== 199) throw new Error('異なる201問が必要です')
    save = record(record(save, first), second)
    save = record(save, first, false)
    for (const q of rest) save = record(save, q)
    const rows = sansuHistory(roundTrip(save), ctx)
    expect(rows).toHaveLength(200)
    expect(rows.at(-1)).toEqual({ question: first, shown: 2, correct: 1 })
    expect(rows.some((row) => row.question.text === second.text)).toBe(false)
    expect(Object.keys(save.questions.stats)).toHaveLength(201)
    expect(save.questions.stats['rika-0001']).toEqual(handmade)
    expect(save.questions.seenIds).toEqual(['rika-0001'])
  })

  it('旧版・範囲外・照合不一致のIDや保存由来の文字列を図鑑に出さない', () => {
    const q = generateSansu(123, 1, ctx.balance).question
    const stat = { shown: 1, correct: 1 }
    const save: Save = {
      ...fresh(),
      questions: {
        seenIds: [],
        stats: {
          'sansu-gen-1': stat,
          'sansu-gen-1-{偽|にせ}': stat,
          'sansu-gen-6-0-50': stat,
          'sansu-gen-1-4294967296-50': stat,
          [`${q.id}0`]: stat,
          [q.id]: { shown: 0, correct: 0 },
        },
      },
    }
    expect(sansuHistory(roundTrip(save), ctx)).toEqual([])
    expect(record(save, { ...q, text: '任意の文' }).questions).toBe(save.questions)
    const forged = record(save, { ...q, explanation: '偽の解説' })
    expect(sansuHistory(forged, ctx)).toEqual([{ question: q, shown: 1, correct: 1 }])
  })
})
