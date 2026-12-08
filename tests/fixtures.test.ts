// テスト用のコンテンツ（fixtures）が、M2 の 2.9 の条件を満たすかを確かめる。

import { describe, expect, it } from 'vitest'
import { plainLength } from '../src/data/checkQuestion.ts'
import { listReadings } from '../src/data/furigana.ts'
import { BALANCE } from '../src/game/balance.ts'
import { HANDMADE_GENRE_IDS } from '../src/game/types.ts'
import { fixtureContent, parseFixture } from './fixtures/content.ts'

describe('fixtures', () => {
  it.each(['full', 'sparse'] as const)('%s はエラーなく読める', (name) => {
    const result = parseFixture(name)
    expect(result.issues.filter((issue) => issue.level === 'error')).toEqual([])
    expect(result.content).not.toBeNull()
  })

  it('full は、手作業の11ジャンル × ★1〜5 の枠がすべて1問以上ある', () => {
    const { coverage } = parseFixture('full')
    expect(coverage.map((c) => c.genre)).toEqual([...HANDMADE_GENRE_IDS])
    for (const { genre, counts } of coverage) {
      expect(
        counts.every((n) => n >= 1),
        genre,
      ).toBe(true)
    }
  })

  it('full に、文字数の上限ちょうどの問題と、ルビの多い問題がある', () => {
    const limits = BALANCE.contentLimits
    const questions = fixtureContent('full').questions
    const longest = questions.find(
      (q) =>
        plainLength(q.text) === limits.questionText &&
        plainLength(q.explanation) === limits.explanation &&
        [q.correct, ...q.wrong].every((c) => plainLength(c) === limits.choice),
    )
    expect(longest).toBeDefined()
    const rubyHeavy = questions.find((q) => listReadings(q.text).length >= 5)
    expect(rubyHeavy).toBeDefined()
  })

  it('sparse は、手作業の各ジャンルにちょうど1問', () => {
    const { coverage } = parseFixture('sparse')
    for (const { genre, counts } of coverage) {
      expect(
        counts.reduce((sum, n) => sum + n, 0),
        genre,
      ).toBe(1)
    }
  })
})
