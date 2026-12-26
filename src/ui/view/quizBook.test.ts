import { expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { answerWrong, battleOf, choose, enter, fresh } from '../../../tests/fixtures/play.ts'
import { quizBook, reviewChoices } from './quizBook.ts'

const ctx = fixtureContext('full')
it('進行中の問題を隠し、答えた後に初めて表示する。復習はセーブを書き換えない', () => {
  const asked = choose(enter(fresh(), ctx), ctx, 'ikimono')
  expect(quizBook(asked, ctx).total).toBe(0)
  const answered = answerWrong(asked, ctx)
  const before = JSON.stringify(answered)
  const book = quizBook(answered, ctx)
  expect(book.total).toBe(1)
  const q = battleOf(asked).current?.question
  if (!q) throw new Error('出題がありません')
  expect(reviewChoices(q).sort()).toEqual([q.correct, ...q.wrong].sort())
  expect(book.genres.get('ikimono')).toEqual([
    { question: battleOf(asked).current?.question, shown: 1, correct: 0 },
  ])
  expect(JSON.stringify(answered)).toBe(before)
  expect(quizBook(fresh(), ctx).total).toBe(0)
})
it('既出リセット後も過去の成績を表示し、今の問題集にないIDと未出題は除外する', () => {
  const save = {
    ...fresh(),
    questions: {
      seenIds: [],
      stats: {
        'ikimono-0001': { shown: 3, correct: 1 },
        'ikimono-0002': { shown: 0, correct: 0 },
        unknown: { shown: 1, correct: 1 },
      },
    },
  }
  const book = quizBook(save, ctx)
  expect(book.total).toBe(1)
  expect(book.genres.get('ikimono')?.[0]).toMatchObject({
    shown: 3,
    correct: 1,
    question: { id: 'ikimono-0001' },
  })
})
