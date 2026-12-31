import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Content, Question } from '../data/schema.ts'
import { BALANCE, type Balance } from './balance.ts'
import { createGameContext } from './context.ts'
import {
  decideStars,
  makeGenreOptions,
  pickHandmadeQuestion,
  pickQuestion,
  pickSwapQuestion,
  recordCorrect,
  recordShown,
  resolveStars,
  shuffleChoices,
  starSearchOrder,
} from './questionPicker.ts'
import { seedRng } from './random.ts'
import { PLAYABLE_GENRE_IDS } from './types.ts'

const q = (
  id: string,
  stars: 1 | 2 | 3 | 4 | 5,
  genre: Question['genre'] = 'ikimono',
): Question => ({
  id,
  genre,
  stars,
  text: `もんだい ${id}`,
  correct: 'あ',
  wrong: ['い', 'う', 'え'],
  explanation: 'かいせつ',
})

const NO_HISTORY = { seenIds: [], recentIds: [] }

/** 問題だけを差し替えたコンテンツの ctx */
function ctxWith(questions: Question[], balance: Balance = BALANCE) {
  const base: Content = fixtureContent('sparse')
  return createGameContext({ ...base, questions }, balance)
}

describe('starSearchOrder（近い★の順。同じ距離なら低い★が先）', () => {
  it('★3 → 3, 2, 4, 1, 5', () => {
    expect(starSearchOrder(3)).toEqual([3, 2, 4, 1, 5])
    expect(starSearchOrder(1)).toEqual([1, 2, 3, 4, 5])
    expect(starSearchOrder(5)).toEqual([5, 4, 3, 2, 1])
  })
})

describe('pickHandmadeQuestion（8.7 の手順 (1)〜(4)）', () => {
  const pick = (
    questions: Question[],
    seen: string[],
    recent: string[],
    stars: 1 | 2 | 3 | 4 | 5,
  ) => pickHandmadeQuestion(seedRng(1), 'ikimono', stars, seen, recent, ctxWith(questions))[0]

  it('(1) 同じ★の未出題から選ぶ', () => {
    const result = pick([q('ikimono-0001', 2), q('ikimono-0002', 3)], [], [], 3)
    expect(result?.question.id).toBe('ikimono-0002')
  })

  it('(2) 同じ★がなければ、近い★の未出題（同じ距離なら低い★）', () => {
    const result = pick([q('ikimono-0001', 2), q('ikimono-0002', 4)], [], [], 3)
    expect(result?.question.id).toBe('ikimono-0001')
    // 遠い★の未出題でも、既出のリセットより先に選ぶ
    const far = pick([q('ikimono-0001', 3), q('ikimono-0002', 5)], ['ikimono-0001'], [], 3)
    expect(far?.question.id).toBe('ikimono-0002')
    expect(far?.seenIds).toEqual(['ikimono-0001'])
  })

  it('(3) すべて既出なら、そのジャンルの既出をリセットし、直近にないものを選ぶ', () => {
    const questions = [q('ikimono-0001', 3), q('ikimono-0002', 3)]
    const result = pick(
      questions,
      ['ikimono-0001', 'ikimono-0002', 'rika-0001'],
      ['ikimono-0001'],
      3,
    )
    expect(result?.question.id).toBe('ikimono-0002')
    // ほかのジャンルの既出は残す
    expect(result?.seenIds).toEqual(['rika-0001'])
  })

  it('(4) 直近の制限も外す（止まらない）', () => {
    const result = pick([q('ikimono-0001', 3)], ['ikimono-0001'], ['ikimono-0001'], 1)
    expect(result?.question.id).toBe('ikimono-0001')
  })

  it('ジャンルに問題がなければ null', () => {
    const [result] = pickHandmadeQuestion(
      seedRng(1),
      'chiri',
      1,
      [],
      [],
      ctxWith([q('ikimono-0001', 1)]),
    )
    expect(result).toBeNull()
  })

  it('sparse（各ジャンル1問）でも、100回続けて出せる', () => {
    const ctx = fixtureContext('sparse')
    let seen: readonly string[] = []
    let recent: string[] = []
    let rng = seedRng(9)
    for (let i = 0; i < 100; i++) {
      const [picked, next] = pickQuestion(rng, 'rika', 5, seen, recent, ctx)
      rng = next
      expect(picked).not.toBeNull()
      if (picked === null) return
      const recorded = recordShown(
        { seenIds: [...picked.seenIds], stats: {} },
        recent,
        picked.question,
        BALANCE.recentQuestionWindow,
      )
      seen = recorded.questions.seenIds
      recent = recorded.recentIds
    }
  })
})

describe('pickQuestion（さんすうはその場で生成する）', () => {
  it('さんすうは問題のファイルがなくても出せる', () => {
    const [picked] = pickQuestion(seedRng(1), 'sansu', 2, [], [], fixtureContext('sparse'))
    expect(picked?.question.genre).toBe('sansu')
    expect(picked?.question.stars).toBe(2)
  })
})

describe('makeGenreOptions（4.3）', () => {
  it('問題があるジャンルから、重複なしで4つ（★の先出しオフなら★を持たない）', () => {
    const ctx = fixtureContext('full', { ...BALANCE, starPreview: false })
    let rng = seedRng(2)
    for (let i = 0; i < 200; i++) {
      const [options, next] = makeGenreOptions(rng, 'relaxed', null, NO_HISTORY, ctx)
      rng = next
      const genres = options.map((o) => o.genre)
      expect(genres).toHaveLength(4)
      expect(new Set(genres).size).toBe(4)
      expect(options.every((o) => o.stars === undefined && !('stars' in o))).toBe(true)
    }
  })

  it('問題のあるジャンルだけが候補に出る。少なければ全部', () => {
    const ctx = ctxWith([q('ikimono-0001', 1), q('rika-0001', 1, 'rika')])
    const [options] = makeGenreOptions(seedRng(1), 'relaxed', null, NO_HISTORY, ctx)
    expect(options.map((o) => o.genre).sort()).toEqual(['ikimono', 'rika', 'sansu'])
  })

  it('11ジャンルすべてが、いつかは候補に出る', () => {
    const ctx = fixtureContext('sparse')
    const seen = new Set<string>()
    let rng = seedRng(3)
    for (let i = 0; i < 100; i++) {
      const [options, next] = makeGenreOptions(rng, 'relaxed', null, NO_HISTORY, ctx)
      rng = next
      for (const o of options) seen.add(o.genre)
    }
    expect(seen.size).toBe(PLAYABLE_GENRE_IDS.length)
  })

  it('チュートリアル戦では、弱点のジャンルが毎回入る', () => {
    const ctx = fixtureContext('full')
    let rng = seedRng(4)
    for (let i = 0; i < 100; i++) {
      const tutorial = { weakness: 'ikimono' as const, firstQuestion: false, weaknessHit: true }
      const [options, next] = makeGenreOptions(rng, 'relaxed', tutorial, NO_HISTORY, ctx)
      rng = next
      expect(options.map((o) => o.genre)).toContain('ikimono')
      expect(new Set(options.map((o) => o.genre)).size).toBe(4)
    }
  })

  it('★の先出し（starPreview）なら、候補ごとに★を持つ。チュートリアルの1問目は全部★1', () => {
    const ctx = fixtureContext('full', { ...BALANCE, starPreview: true })
    const [options] = makeGenreOptions(seedRng(5), 'challenge', null, NO_HISTORY, ctx)
    expect(options.every((o) => o.stars !== undefined)).toBe(true)
    const tutorial = { weakness: 'ikimono' as const, firstQuestion: true, weaknessHit: false }
    const [first] = makeGenreOptions(seedRng(5), 'challenge', tutorial, NO_HISTORY, ctx)
    expect(first.map((o) => o.stars)).toEqual([1, 1, 1, 1])
  })
})

describe('resolveStars（★の先出しで見せる★を、実際に出る★にそろえる）', () => {
  const questions = [q('ikimono-0001', 5), q('ikimono-0002', 2), q('ikimono-0003', 4)]
  const ctx = ctxWith(questions)

  it('抽選した★に出せる問題があれば、その★のまま', () => {
    expect(resolveStars('ikimono', 5, [], [], ctx)).toBe(5)
  })
  it('★5 を見尽くしていたら、まだ見ていない問題がある近い★に（★4 も見ていれば ★2）', () => {
    expect(resolveStars('ikimono', 5, ['ikimono-0001'], [], ctx)).toBe(4)
    expect(resolveStars('ikimono', 5, ['ikimono-0001', 'ikimono-0003'], [], ctx)).toBe(2)
  })
  it('見せた★と、その★で選んだ問題の★が必ず一致する', () => {
    for (const seen of [
      [],
      ['ikimono-0001'],
      ['ikimono-0001', 'ikimono-0003'],
      ['ikimono-0001', 'ikimono-0002', 'ikimono-0003'],
    ]) {
      for (const recent of [
        [],
        ['ikimono-0001'],
        ['ikimono-0001', 'ikimono-0002', 'ikimono-0003'],
      ]) {
        for (const drawn of [1, 2, 3, 4, 5] as const) {
          const shown = resolveStars('ikimono', drawn, seen, recent, ctx)
          const [picked] = pickHandmadeQuestion(seedRng(9), 'ikimono', shown, seen, recent, ctx)
          expect(picked?.question.stars).toBe(shown)
        }
      }
    }
  })
  it('さんすう（その場で作る）は、抽選した★のまま', () => {
    expect(resolveStars('sansu', 5, [], [], ctx)).toBe(5)
  })
  it('候補の★も、見た問題の記録から求める', () => {
    const preview = ctxWith(questions, { ...BALANCE, starPreview: true })
    const seenIds = ['ikimono-0001', 'ikimono-0003']
    let rng = seedRng(10)
    for (let i = 0; i < 50; i++) {
      const [options, next] = makeGenreOptions(
        rng,
        'challenge',
        null,
        { seenIds, recentIds: [] },
        preview,
      )
      rng = next
      const ikimono = options.find((o) => o.genre === 'ikimono')
      if (ikimono !== undefined) expect(ikimono.stars).toBe(2)
    }
  })
})

describe('decideStars（チュートリアルの★の固定。D6）', () => {
  const draws = (tutorial: Parameters<typeof decideStars>[3], genre: 'ikimono' | 'rika') => {
    let rng = seedRng(6)
    const stars: number[] = []
    for (let i = 0; i < 50; i++) {
      const [s, next] = decideStars(rng, genre, 'challenge', tutorial, BALANCE)
      rng = next
      stars.push(s)
    }
    return stars
  }

  it('1問目は、どのジャンルでも★1', () => {
    expect(
      new Set(draws({ weakness: 'ikimono', firstQuestion: true, weaknessHit: false }, 'rika')),
    ).toEqual(new Set([1]))
  })

  it('弱点に初めて正解するまで、弱点のジャンルは★1。ほかのジャンルと、正解した後は抽選', () => {
    const before = { weakness: 'ikimono' as const, firstQuestion: false, weaknessHit: false }
    expect(new Set(draws(before, 'ikimono'))).toEqual(new Set([1]))
    expect(new Set(draws(before, 'rika')).size).toBeGreaterThan(1)
    const after = { ...before, weaknessHit: true }
    expect(new Set(draws(after, 'ikimono')).size).toBeGreaterThan(1)
  })

  it('チュートリアルでなければ抽選', () => {
    expect(new Set(draws(null, 'ikimono')).size).toBeGreaterThan(1)
  })
})

describe('出題記録（8.7 の手順 6）', () => {
  const empty: Save['questions'] = { seenIds: [], stats: {} }

  it('seenIds・直近・stats.shown を更新し、直近は window 件に切り詰める', () => {
    const recent = Array.from({ length: 20 }, (_, i) => `rika-${String(i + 1).padStart(4, '0')}`)
    const result = recordShown(empty, recent, q('ikimono-0001', 1), 20)
    expect(result.questions.seenIds).toEqual(['ikimono-0001'])
    expect(result.questions.stats['ikimono-0001']).toEqual({ shown: 1, correct: 0 })
    expect(result.recentIds).toHaveLength(20)
    expect(result.recentIds.at(-1)).toBe('ikimono-0001')
    expect(result.recentIds[0]).toBe('rika-0002')
    const correct = recordCorrect(result.questions, q('ikimono-0001', 1))
    expect(correct.stats['ikimono-0001']).toEqual({ shown: 1, correct: 1 })
  })

  it('生成した問題は記録しない', () => {
    const [picked] = pickQuestion(seedRng(1), 'sansu', 1, [], [], fixtureContext('sparse'))
    if (picked === null) throw new Error('生成できません')
    const result = recordShown(empty, [], picked.question, 20)
    expect(result.questions).toBe(empty)
    expect(result.recentIds).toEqual([])
    expect(recordCorrect(empty, picked.question)).toBe(empty)
  })

  it('選択肢のシャッフルは、正解とまちがい3つの並べ替え', () => {
    const question = q('ikimono-0001', 1)
    const [order] = shuffleChoices(seedRng(1), question)
    expect([...order].sort()).toEqual(['あ', 'い', 'う', 'え'])
  })
})

describe('のんびりの復習', () => {
  const ctx = ctxWith([q('a', 1), q('b', 1), q('c', 2), q('d', 2)])
  const seen = ['a', 'b', 'c']
  it('★1を見尽くしても直近と別の★1を選び、★2の履歴は残す', () => {
    expect(resolveStars('ikimono', 1, seen, ['b'], ctx, 'relaxed')).toBe(1)
    const [picked] = pickQuestion(seedRng(1), 'ikimono', 1, seen, ['b'], ctx, 'relaxed')
    expect(picked?.question.id).toBe('a')
    expect(picked?.seenIds).toEqual(['c'])
  })
  it('直近にしか★1がなければ★2。ほかのモードは未出題優先のまま', () => {
    expect(resolveStars('ikimono', 1, seen, ['a', 'b'], ctx, 'relaxed')).toBe(2)
    for (const mode of ['normal', 'challenge'] as const) {
      expect(resolveStars('ikimono', 1, seen, ['b'], ctx, mode)).toBe(2)
    }
  })
})

describe('プレイヤーごとの出題履歴', () => {
  const pool = ['a', 'b', 'c', 'd'].map((id) => q(id, 2))
  const ctx = ctxWith(pool)
  const stats = {
    b: { shown: 1, correct: 0 },
    c: { shown: 2, correct: 1 },
    d: { shown: 2, correct: 2 },
  }
  it('同率に設定すると通常・べつのみちの両方で履歴に左右されない', () => {
    const equal = ctxWith(pool, { ...BALANCE, questionWeights: [1, 1, 1, 1] })
    const current = q('d', 2)
    for (let i = 0; i < 100; i++) {
      expect(pickQuestion(i, 'ikimono', 2, [], [], equal, 'normal', stats)).toEqual(
        pickQuestion(i, 'ikimono', 2, [], [], equal),
      )
      expect(pickSwapQuestion(i, current, [], [], equal, stats)).toEqual(
        pickSwapQuestion(i, current, [], [], equal),
      )
    }
  })
  it('同じ★では未表示、正解なし、正解1回、正解2回以上を4:3:2:1で引く', () => {
    const counts: Record<string, number> = {}
    for (let seed = 0; seed < 10000; seed++) {
      const [pick, next] = pickQuestion(seed, 'ikimono', 2, [], [], ctx, 'relaxed', stats)
      const id = pick?.question.id ?? ''
      counts[id] = (counts[id] ?? 0) + 1
      if (seed < 100) {
        const [original, after] = pickQuestion(seed, 'ikimono', 2, [], [], ctx, 'relaxed')
        expect(next).toBe(after)
        expect(pickQuestion(seed, 'ikimono', 2, [], [], ctx, 'relaxed', {})).toEqual([
          original,
          after,
        ])
      }
    }
    for (const [id, n] of Object.entries({ a: 4000, b: 3000, c: 2000, d: 1000 }))
      expect(Math.abs((counts[id] ?? 0) - n)).toBeLessThan(170)
  })
  it('未表示でも一巡・直近の除外が先。別のプレイヤーへ履歴を書き込まない', () => {
    const other = {}
    for (let i = 0; i < 30; i++) {
      expect(
        pickQuestion(i, 'ikimono', 2, ['a', 'b'], ['c'], ctx, 'normal', stats)[0]?.question.id,
      ).toBe('d')
      expect(pickQuestion(i, 'ikimono', 2, [], [], ctx, 'normal', other)).toEqual(
        pickQuestion(i, 'ikimono', 2, [], [], ctx, 'normal'),
      )
    }
    expect(other).toEqual({})
  })
})
