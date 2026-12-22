// v7（M19：仲間が戦う形）では、v6 以前の保存を読まない（M19 の N14：移行は作らず、古い保存は作り直す）。
// v6 の見本（tests/fixtures/saves/v6）は、M19 の最初に v4 の見本を v6 のコードで移行したもの。
// M20 で家族の端末の v6 の保存をどうするか（移行を書くか）を決めたら、ここを「読める」の確かめに替える。

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { decodeSave } from '../src/db/decode.ts'
import { CURRENT_SCHEMA_VERSION } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'

const production = (() => {
  const read = readRawContent(resolve('src/data'))
  const parsed = parseContent(read.raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()

const SAMPLES = ['v1', 'v2', 'v4', 'v6'].flatMap((version) => {
  const dir = resolve('tests/fixtures/saves', version)
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((file) => ({ version, file, dir }))
})

describe('v6 以前の保存（M19 の N14）', () => {
  it('今の版は 10。v6 の見本が5個ある', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(10)
    expect(SAMPLES.filter((s) => s.version === 'v6')).toHaveLength(5)
  })

  for (const { version, file, dir } of SAMPLES) {
    it(`${version}/${file}：読めない（noMigration）`, () => {
      const raw: unknown = JSON.parse(readFileSync(resolve(dir, file), 'utf8'))
      expect(decodeSave(raw, production)).toEqual({ ok: false, reason: 'noMigration' })
    })
  }
})
