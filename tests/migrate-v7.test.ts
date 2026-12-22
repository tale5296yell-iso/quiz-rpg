// v7 → v8 の移行（M20 の D11：呼び笛）。かけら 0・笛は まだ・天井は空・来た回数 1・戦闘の途中なら この戦闘の かけら 0。
// v7 の見本（tests/fixtures/saves/v7）は、M20 の最初に今の形から M20 で足した欄を外して作ったもの
// （v7 と v8 の違いは その欄だけ）。new：はじめたばかり、question：戦闘の途中、stage-clear：ステージクリアの場面

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { decodeSave } from '../src/db/decode.ts'
import { CURRENT_SCHEMA_VERSION, MIGRATIONS } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'

const production = (() => {
  const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()

const DIR = resolve('tests/fixtures/saves/v7')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

describe('v7 → v8（M20）', () => {
  it('v7 の見本が3つある', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(11)
    expect(files).toHaveLength(3)
  })

  for (const file of files) {
    it(`${file}：今の版で読め、新しい欄は既定の値`, () => {
      const raw: unknown = deepFreeze(JSON.parse(readFileSync(resolve(DIR, file), 'utf8')))
      const decoded = decodeSave(raw, production)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      const save = decoded.save
      expect(save.schemaVersion).toBe(11)
      expect(save.progress.feathers).toBe(0)
      expect(save.progress.shards).toBe(0)
      expect(save.progress.whistle).toEqual({ given: false, pity: {} })
      for (const c of save.progress.companions) expect(c.visits).toBe(1)
      if (save.run?.battle != null) expect(save.run.battle.shardsGained).toBe(0)
    })
  }

  it('移行は入力を書き換えず、ほかの欄はそのまま', () => {
    const raw = deepFreeze(JSON.parse(readFileSync(resolve(DIR, 'question.json'), 'utf8')))
    const migrate = MIGRATIONS[7]
    if (migrate === undefined) throw new Error('MIGRATIONS[7] がありません')
    const out = migrate(raw) as Record<string, unknown>
    expect(out.schemaVersion).toBe(8)
    expect(out.records).toEqual(raw.records)
    expect(out.bestiary).toEqual(raw.bestiary)
  })
})
