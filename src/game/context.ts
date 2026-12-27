// ゲームのロジックが受け取る読み取り専用の入力（design.md 8.8、M2 の D13）。
// BALANCE を入れるのはロジックの外（scripts/sim.ts、テスト、M3 の画面の入口）。
// ctx は状態ではないので、索引に Map を使ってよい（保存もしない）。

import type { Area, Content, Monster, Question } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import { isSuspended } from './questionAvailability.ts'
import {
  GENERATED_GENRE_IDS,
  type GenreId,
  PLAYABLE_GENRE_IDS,
  STARS,
  type Stars,
} from './types.ts'

export type QuestionIndex = {
  /** ジャンルごとの問題（コンテンツの並び順のまま） */
  readonly byGenre: ReadonlyMap<GenreId, readonly Question[]>
  /** ジャンル × ★ ごとの問題 */
  readonly byGenreStars: ReadonlyMap<string, readonly Question[]>
  /** 問題が1問以上あるジャンル（自動生成のジャンルは常に含む。PLAYABLE_GENRE_IDS の順） */
  readonly availableGenres: readonly GenreId[]
  readonly monsterById: ReadonlyMap<string, Monster>
  readonly areaById: ReadonlyMap<string, Area>
  /**
   * モンスターのランク（M24 の D3）：ふるさとのエリア（ステージの monsterIds・bossId・rareMonsterId に出る、order の
   * いちばん小さいエリア）の順から ⌈order ÷ rankAreaSpan⌉。修行の子は数えない（仲間にならない）。無ければ 1 として扱う
   */
  readonly rankById: ReadonlyMap<string, number>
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
  const questions = content.questions.filter((q) => !isSuspended(q))
  for (const q of questions) {
    push(byGenre, q.genre, q)
    push(byGenreStars, genreStarsKey(q.genre, q.stars), q)
  }
  // 並びを決めるため、★の空の枠も作っておく
  for (const genre of PLAYABLE_GENRE_IDS) {
    for (const stars of STARS) {
      const key = genreStarsKey(genre, stars)
      if (!byGenreStars.has(key)) byGenreStars.set(key, [])
    }
  }
  const availableGenres = PLAYABLE_GENRE_IDS.filter(
    (genre) => isGeneratedGenre(genre) || (byGenre.get(genre)?.length ?? 0) > 0,
  )
  return {
    content: { ...content, questions },
    balance,
    index: {
      byGenre,
      byGenreStars,
      availableGenres,
      monsterById: new Map(content.monsters.map((m) => [m.id, m])),
      areaById: new Map(content.areas.map((a) => [a.id, a])),
      rankById: buildRankIndex(content.areas, balance),
    },
  }
}

/** モンスター → ランク（ふるさとのエリアの順から。M24 の D3） */
function buildRankIndex(areas: readonly Area[], balance: Balance): Map<string, number> {
  const ranks = new Map<string, number>()
  const span = Math.max(1, balance.party.rankAreaSpan)
  for (const area of [...areas].sort((a, b) => a.order - b.order)) {
    const rank = Math.max(1, Math.ceil(area.order / span))
    const ids = [
      ...area.stages.flatMap((s) => s.monsterIds),
      area.bossId,
      ...(area.rareMonsterId === undefined ? [] : [area.rareMonsterId]),
    ]
    for (const id of ids) if (!ranks.has(id)) ranks.set(id, rank)
  }
  return ranks
}
