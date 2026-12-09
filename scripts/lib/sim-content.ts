// sim 専用の合成の問題（M2 の D21）。src/data にも fixtures にも置かない。
// 想定プレイヤーにとって、問題の中身は★とジャンルしか意味がないので、文は決まった形にする。

import type { Content, Question } from '../../src/data/schema.ts'
import type { Balance } from '../../src/game/balance.ts'
import { areaMonsterIds } from '../../src/game/stages.ts'
import {
  GENERATED_GENRE_IDS,
  type GenreId,
  HANDMADE_GENRE_IDS,
  STARS,
  type Stars,
} from '../../src/game/types.ts'
import { DEEP_STOCK, type Stock } from './sim-config.ts'

const GENERATED: readonly GenreId[] = GENERATED_GENRE_IDS

/** 最初のエリア（order が最小）のモンスターの弱点のうち、手作業のジャンル（1回目のプレイテストの問題の組） */
export function firstAreaWeaknessGenres(content: Content): GenreId[] {
  const first = [...content.areas].sort((a, b) => a.order - b.order)[0]
  if (first === undefined) return []
  const ids = new Set(areaMonsterIds(first))
  const weaknesses = new Set(content.monsters.filter((m) => ids.has(m.id)).map((m) => m.weakness))
  return HANDMADE_GENRE_IDS.filter((g) => weaknesses.has(g))
}

/** ★ごとの問題数 */
function countFor(stars: Stars, stock: Stock, balance: Balance): number {
  return stock === 'deep' ? DEEP_STOCK : (balance.contentTargets.starCounts[stars - 1] ?? 0)
}

/** 合成の問題を作る（ジャンル × ★ ごとに、在庫の数だけ） */
export function syntheticQuestions(
  genres: readonly GenreId[],
  stock: Stock,
  balance: Balance,
): Question[] {
  const questions: Question[] = []
  for (const genre of genres) {
    if (GENERATED.includes(genre)) continue
    let n = 0
    for (const stars of STARS) {
      for (let i = 0; i < countFor(stars, stock, balance); i++) {
        n += 1
        questions.push({
          id: `${genre}-${String(n).padStart(4, '0')}`,
          genre,
          stars,
          text: `しむ ${genre} ★${stars} の もんだい ${n}`,
          correct: 'せいかい',
          wrong: ['まちがい1', 'まちがい2', 'まちがい3'],
          explanation: 'しむの かいせつ',
        })
      }
    }
  }
  return questions
}

/** 本番のモンスター・エリアに、合成の問題を入れたコンテンツ */
export function syntheticContent(
  base: Content,
  set: 'playtest1' | 'v01',
  stock: Stock,
  balance: Balance,
): Content {
  const genres = set === 'playtest1' ? firstAreaWeaknessGenres(base) : [...HANDMADE_GENRE_IDS]
  return { ...base, questions: syntheticQuestions(genres, stock, balance) }
}
