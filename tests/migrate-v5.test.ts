// v5 → v6 の移行（M16 の実機の指摘：地図の いまここ を「最後に入ったエリア」に）。
// 進み具合に lastAreaId を足す：進行中の run があればそのエリア、なければ null。ほかは同じ。
// v5 の見本は、v4 の見本を今のコードで v5 まで移行したもの（v5 の形は v4 → v5 の移行の結果と同じ）。

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { decodeSave } from '../src/db/decode.ts'
import { MIGRATIONS, migrateSave } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { newSave } from '../src/game/save.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'

const DIR = resolve('tests/fixtures/saves/v4')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

const production = (() => {
  const read = readRawContent(resolve('src/data'))
  const parsed = parseContent(read.raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** v4 の見本を v5 まで移行したもの */
function v5Of(file: string): Json {
  const raw: unknown = JSON.parse(readFileSync(resolve(DIR, file), 'utf8'))
  const migrated = migrateSave(raw, { current: 5 })
  if (!migrated.ok || !isObject(migrated.raw)) throw new Error(`v5 にできません: ${file}`)
  return migrated.raw
}

describe('v5 → v6', () => {
  for (const file of files) {
    it(`${file}：lastAreaId に進行中の run のエリアが入り、ほかは同じ。今の版で読める`, () => {
      const v5 = deepFreeze(v5Of(file))
      expect(v5.schemaVersion).toBe(5)
      const migrate = MIGRATIONS[5]
      if (migrate === undefined) throw new Error('移行がありません')
      const v6 = migrate(v5)
      if (!isObject(v6) || !isObject(v6.progress) || !isObject(v5.progress)) throw new Error('形')
      const runArea = isObject(v5.run) ? v5.run.areaId : null
      expect(v6).toEqual({
        ...v5,
        schemaVersion: 6,
        progress: { ...v5.progress, lastAreaId: runArea },
      })
      const decoded = decodeSave(v6, production)
      expect(decoded.ok).toBe(true)
    })
  }

  it('run がなければ lastAreaId は null', () => {
    const {
      schemaVersion: _v,
      progress,
      ...rest
    } = newSave({
      id: 'p',
      now: 0,
      name: 'テスト',
      difficulty: 'relaxed',
      display: 'kanji',
    })
    const { lastAreaId: _l, ...v5Progress } = progress
    const v5 = deepFreeze({ ...rest, schemaVersion: 5, progress: v5Progress })
    const v6 = MIGRATIONS[5]?.(v5)
    expect(isObject(v6) && isObject(v6.progress) ? v6.progress.lastAreaId : 'なし').toBeNull()
  })
})
