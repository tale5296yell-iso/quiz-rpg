import { expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext, genreStarsKey } from '../src/game/context.ts'
import { PLAYABLE_GENRE_IDS, STARS } from '../src/game/types.ts'
import { quizBook } from '../src/ui/view/quizBook.ts'
import { fresh } from './fixtures/play.ts'

it('なぞなぞを出題・図鑑・エリア・敵から外し、残した全ジャンルはどの★でも遊べる', () => {
  const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
  if (!content) throw new Error('コンテンツを読み込めません')
  const ctx = createGameContext(content, BALANCE)
  expect(ctx.index.availableGenres).toEqual(PLAYABLE_GENRE_IDS)
  expect(PLAYABLE_GENRE_IDS).not.toContain('nazonazo')
  expect(ctx.index.byGenre.has('nazonazo')).toBe(false)
  for (const genre of PLAYABLE_GENRE_IDS) {
    if (genre === 'sansu') continue
    for (const stars of STARS)
      expect(ctx.index.byGenreStars.get(genreStarsKey(genre, stars))?.length).toBeGreaterThan(0)
  }
  expect(content.areas.flatMap((a) => a.theme)).not.toContain('nazonazo')
  expect(content.monsters.flatMap((m) => [m.weakness, m.favorite])).not.toContain('nazonazo')
  const save = fresh()
  for (const id of ['nazonazo-0001', 'eigo-0162', 'eigo-0001'])
    save.questions.stats[id] = { shown: 1, correct: 1 }
  const book = quizBook(save, ctx)
  expect(book.genres.has('nazonazo')).toBe(false)
  expect(book.genres.get('eigo')?.map((e) => e.question.id)).toEqual(['eigo-0001'])
  expect(book.total).toBe(1)
})
