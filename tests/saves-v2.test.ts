// v2 の保存データ（M10 の公開から家族の端末にある形）を、今の版で読めることの確かめ（M12 の D3・C5）。
// 見本（tests/fixtures/saves/v2）は M12 で、本番のコンテンツとゲームのコードで架空のプレイヤーを遊ばせて作った
// （森をボスに一度負けてクリアし、2周目の3問目の出題中）。家族の書き出した JSON はリポジトリに入れない。
// 見本そのものを正とし、作り直さない（今の版で読めなくなったら、それは家族のデータが読めなくなること）。

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { decodeSave } from '../src/db/decode.ts'
import { parseImportText } from '../src/db/exportImport.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { act } from './fixtures/play.ts'

const DIR = resolve('tests/fixtures/saves/v2')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

const production = (() => {
  const read = readRawContent(resolve('src/data'))
  const parsed = parseContent(read.raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()

function load(file: string): unknown {
  return JSON.parse(readFileSync(resolve(DIR, file), 'utf8'))
}

describe('v2 の見本を今の版で読む', () => {
  it('見本が1個ある', () => {
    expect(files).toEqual(['production-cleared-question.json'])
  })

  for (const file of files) {
    it(`${file}：検証・修復を通り、中身が変わらない。続きの1手を進められる`, () => {
      const raw = deepFreeze(load(file))
      const decoded = decodeSave(raw, production)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      // 経験値・レベル・クリアの記録・図鑑・進行中のエリアがそのまま（移行も修復もしない）
      expect(decoded.repairs).toEqual([])
      expect(decoded.save).toEqual(raw)
      expect(decoded.save.schemaVersion).toBe(2)
      expect(decoded.save.progress.clearedAreaIds).toEqual(['forest'])

      // 出題中の問題に正解して、続きから遊べる
      const current = decoded.save.run?.battle?.current
      if (current === undefined || current === null) throw new Error('出題中ではありません')
      const next = act(
        decoded.save,
        { type: 'answer', choice: current.question.correct },
        production,
      )
      expect(next.eventSeq).toBe(decoded.save.eventSeq + 1)
    })
  }

  it('v2 の書き出しファイルを読み込める', () => {
    const save = load('production-cleared-question.json')
    const text = JSON.stringify({ app: 'shitteru-quest', kind: 'save', exportedAt: 0, save })
    expect(parseImportText(text, production).ok).toBe(true)
  })
})
