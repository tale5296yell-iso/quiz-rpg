// v2 の保存データ（M10 の公開から家族の端末にある形）を、今の版（v4）で読めることの確かめ（M12 の D3・C5、M13 の D2）。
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
import { CURRENT_SCHEMA_VERSION } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { lastStageIndex, reachableStageIndex } from '../src/game/stages.ts'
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

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

function load(file: string): Json {
  const raw: unknown = JSON.parse(readFileSync(resolve(DIR, file), 'utf8'))
  if (!isObject(raw)) throw new Error(`オブジェクトではありません: ${file}`)
  return raw
}

describe('v2 の見本を今の版（v4）で読む', () => {
  it('見本が1個ある', () => {
    expect(files).toEqual(['production-cleared-question.json'])
  })

  for (const file of files) {
    it(`${file}：v4 に移行して読める。経験値・図鑑・クリアは同じ、進行中の挑戦は捨て、森は全ステージを選べる`, () => {
      const raw = deepFreeze(load(file))
      expect(raw.schemaVersion).toBe(2)
      const decoded = decodeSave(raw, production)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      const save = decoded.save
      expect(decoded.repairs).toEqual([])
      expect(save.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)

      // 移行の前と同じ：プロフィール・経験値・クリアしたエリア・連続敗北数・図鑑・出題の記録・説明
      const progress = isObject(raw.progress) ? raw.progress : {}
      expect(save.profile).toEqual(raw.profile)
      expect(save.progress.exp).toBe(progress.exp)
      expect(save.progress.clearedAreaIds).toEqual(['forest'])
      expect(save.progress.lossStreaks).toEqual(progress.lossStreaks)
      expect(save.bestiary).toEqual(raw.bestiary)
      expect(save.questions).toEqual(raw.questions)
      expect(save.tutorial).toEqual(raw.tutorial)

      // 進行中の挑戦は捨てる（出題中だったが、地図から入り直すと全快で始まる。M13 の D2）
      expect(save.run).toBeNull()
      expect(save.events).toEqual([])
      expect(save.progress.reachedStage).toEqual({})

      // 森はクリア済みなので、ボスのステージまで選べる
      const forest = production.index.areaById.get('forest')
      if (forest === undefined) throw new Error('森がありません')
      expect(reachableStageIndex(save, forest)).toBe(lastStageIndex(forest))

      // 記録：クリア回数・最大コンボ・ノーダメージはボスのステージの枠へ。最少問題数は取り直す
      const before = isObject(raw.records) && isObject(raw.records.forest) ? raw.records.forest : {}
      expect(save.records.forest).toEqual({
        clears: before.clears,
        stages: {},
        boss: {
          clears: before.clears,
          bestCombo: before.bestCombo,
          fewestQuestions: null,
          noDamageClear: before.noDamageClear,
          // v4 のミッションの王冠は「まだ」（M13 の 7.2）
          missions: [],
        },
      })

      // 移行した save で、最後のステージから遊べる
      const next = act(
        save,
        { type: 'startStage', areaId: 'forest', stageIndex: lastStageIndex(forest), seed: 1 },
        production,
      )
      expect(next.run?.stageIndex).toBe(lastStageIndex(forest))
    })
  }

  it('v2 の書き出しファイルを読み込める（run を捨てたことは知らせない：移行は修復ではない）', () => {
    const save = load('production-cleared-question.json')
    const text = JSON.stringify({ app: 'shitteru-quest', kind: 'save', exportedAt: 0, save })
    const result = parseImportText(text, production)
    expect(result.ok).toBe(true)
  })
})
