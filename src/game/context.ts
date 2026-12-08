// ゲームのロジックが受け取る読み取り専用の入力（design.md 8.8、M2 の D13）。
// BALANCE を入れるのはロジックの外（scripts/sim.ts、テスト、M3 の画面の入口）。
// ctx は状態ではないので、索引に Map を使ってよい（保存もしない）。

import type { Area, Content, Monster, Question } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import { GENERATED_GENRE_IDS, GENRE_IDS, type GenreId, STARS, type Stars } from './types.ts'

export type QuestionIndex = {
  /** ジャンルごとの問題（コンテンツの並び順のまま） */
  readonly byGenre: ReadonlyMap<GenreId, readonly Question[]>
  /** ジャンル × ★ ごとの問題 */
  readonly byGenreStars: ReadonlyMap<string, readonly Question[]>
  /** 問題が1問以上あるジャンル（自動生成のジャンルは常に含む。GENRE_IDS の順） */
  readonly availableGenres: readonly GenreId[]
  readonly monsterById: ReadonlyMap<string, Monster>
  readonly areaById: ReadonlyMap<string, Area>
}

export type GameContext = {
  readonly content: Content
  readonly balance: Balance
  readonly index: QuestionIndex
}

const GENERATED: readonly GenreId[] = GENERATED_GENRE_IDS

/** 自動生成のジャンルか（問題のファイルを持たず、その場で作る） */
export function isGeneratedGenre(genre: GenreId): boolean {
  return GENERATED.includes(genre)
}

export function genreStarsKey(genre: GenreId, stars: Stars): string {
  return `${genre}:${stars}`
}

export function createGameContext(content: Content, balance: Balance): GameContext {
  const byGenre = new Map<GenreId, Question[]>()
  const byGenreStars = new Map<string, Question[]>()
  const push = <K>(map: Map<K, Question[]>, key: K, q: Question) => {
    const list = map.get(key)
    if (list === undefined) map.set(key, [q])
    else list.push(q)
  }
  for (const q of content.questions) {
    push(byGenre, q.genre, q)
    push(byGenreStars, genreStarsKey(q.genre, q.stars), q)
  }
  // 並びを決めるため、★の空の枠も作っておく
  for (const genre of GENRE_IDS) {
    for (const stars of STARS) {
      const key = genreStarsKey(genre, stars)
      if (!byGenreStars.has(key)) byGenreStars.set(key, [])
    }
  }
  const availableGenres = GENRE_IDS.filter(
    (genre) => isGeneratedGenre(genre) || (byGenre.get(genre)?.length ?? 0) > 0,
  )
  return {
    content,
    balance,
    index: {
      byGenre,
      byGenreStars,
      availableGenres,
      monsterById: new Map(content.monsters.map((m) => [m.id, m])),
      areaById: new Map(content.areas.map((a) => [a.id, a])),
    },
  }
}
