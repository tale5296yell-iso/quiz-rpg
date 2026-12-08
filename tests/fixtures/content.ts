// テスト用のコンテンツ（M2 の 2.9）。本番のデータ（src/data）には混ぜない。
// JSON を静的に import して parseContent に通す。fs も import.meta も使わないので、
// src のテスト（tsconfig.app）からも scripts のテスト（tsconfig.node）からも使える。

import {
  type ParseContentResult,
  parseContent,
  type RawContent,
} from '../../src/data/parseContent.ts'
import type { Content } from '../../src/data/schema.ts'
import { BALANCE } from '../../src/game/balance.ts'
import { createGameContext, type GameContext } from '../../src/game/context.ts'
import areas from './content/areas.json'
import fullChiri from './content/full/questions/chiri.json'
import fullEigo from './content/full/questions/eigo.json'
import fullGeijutsu from './content/full/questions/geijutsu.json'
import fullIkimono from './content/full/questions/ikimono.json'
import fullKotoba from './content/full/questions/kotoba.json'
import fullNazonazo from './content/full/questions/nazonazo.json'
import fullNorimono from './content/full/questions/norimono.json'
import fullRekishi from './content/full/questions/rekishi.json'
import fullRika from './content/full/questions/rika.json'
import fullSports from './content/full/questions/sports.json'
import fullTabemono from './content/full/questions/tabemono.json'
import monsters from './content/monsters.json'
import sparseChiri from './content/sparse/questions/chiri.json'
import sparseEigo from './content/sparse/questions/eigo.json'
import sparseGeijutsu from './content/sparse/questions/geijutsu.json'
import sparseIkimono from './content/sparse/questions/ikimono.json'
import sparseKotoba from './content/sparse/questions/kotoba.json'
import sparseNazonazo from './content/sparse/questions/nazonazo.json'
import sparseNorimono from './content/sparse/questions/norimono.json'
import sparseRekishi from './content/sparse/questions/rekishi.json'
import sparseRika from './content/sparse/questions/rika.json'
import sparseSports from './content/sparse/questions/sports.json'
import sparseTabemono from './content/sparse/questions/tabemono.json'

export type FixtureName = 'full' | 'sparse'

const QUESTION_FILES: Readonly<Record<FixtureName, Readonly<Record<string, unknown>>>> = {
  full: {
    ikimono: fullIkimono,
    rika: fullRika,
    chiri: fullChiri,
    rekishi: fullRekishi,
    kotoba: fullKotoba,
    eigo: fullEigo,
    tabemono: fullTabemono,
    sports: fullSports,
    norimono: fullNorimono,
    geijutsu: fullGeijutsu,
    nazonazo: fullNazonazo,
  },
  sparse: {
    ikimono: sparseIkimono,
    rika: sparseRika,
    chiri: sparseChiri,
    rekishi: sparseRekishi,
    kotoba: sparseKotoba,
    eigo: sparseEigo,
    tabemono: sparseTabemono,
    sports: sparseSports,
    norimono: sparseNorimono,
    geijutsu: sparseGeijutsu,
    nazonazo: sparseNazonazo,
  },
}

export function fixtureRaw(name: FixtureName): RawContent {
  // JSON の import は呼び出しのたびに同じオブジェクトなので、写してから渡す（テストが書き換えても他に響かないように）
  return structuredClone({ questionFiles: QUESTION_FILES[name], monsters, areas, retiredIds: [] })
}

export function parseFixture(name: FixtureName): ParseContentResult {
  return parseContent(fixtureRaw(name), { balance: BALANCE })
}

/** fixtures のコンテンツ（エラーがあれば例外） */
export function fixtureContent(name: FixtureName): Content {
  const result = parseFixture(name)
  if (result.content === null) {
    const errors = result.issues.filter((issue) => issue.level === 'error')
    throw new Error(
      `fixtures（${name}）にエラーがあります: ${errors.map((e) => `${e.where}: ${e.message}`).join(' / ')}`,
    )
  }
  return result.content
}

/** fixtures のコンテンツと BALANCE で作った ctx（balance は差し替えられる） */
export function fixtureContext(
  name: FixtureName = 'full',
  balance: GameContext['balance'] = BALANCE,
): GameContext {
  return createGameContext(fixtureContent(name), balance)
}
