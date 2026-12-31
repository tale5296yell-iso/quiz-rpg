import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { answerWrong, choose, enter, fightUntilEnd, veteran } from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import {
  exportSave,
  isTooLarge,
  MAX_IMPORT_BYTES,
  parseImportText,
  safeFileNamePart,
} from './exportImport.ts'
import { CURRENT_SCHEMA_VERSION } from './migrate.ts'

const ctx = fixtureContext('full')
const meta = { exportedAt: 1_765_000_000_000, dateLabel: '20261208' }

function started(): Save {
  return enter(veteran(30), ctx, 11)
}

/** 3つの場面：戦闘の途中（出題中）・決着の結果表示（勝って won）・戦闘の外（マップ） */
const scenes: Record<string, () => Save> = {
  question: () => choose(started(), ctx),
  wrongResult: () => answerWrong(choose(started(), ctx), ctx),
  won: () => fightUntilEnd(started(), ctx, true),
  outside: () => veteran(12),
}

describe('書き出し → 読み込み', () => {
  for (const [name, make] of Object.entries(scenes)) {
    it(`同じ状態に戻る（${name}）`, () => {
      const save = make()
      const file = exportSave(save, meta)
      expect(parseImportText(file.text, ctx)).toEqual({ ok: true, save, repairs: [] })
    })
  }

  it('2万問を一巡したときも、手元に書き出したファイルから履歴を戻せる', () => {
    const seenIds = Array.from(
      { length: 20_000 },
      (_, i) => 'norimono-' + String(i + 1).padStart(5, '0'),
    )
    const stats = Object.fromEntries(seenIds.map((id) => [id, { shown: 12, correct: 10 }]))
    const save = { ...veteran(), questions: { seenIds, stats } }
    const { text } = exportSave(save, meta)
    const size = new TextEncoder().encode(text).length
    expect(size).toBeGreaterThan(1024 * 1024)
    expect(isTooLarge(size)).toBe(false)
    const imported = parseImportText(text, ctx)
    expect(imported.ok && imported.save.questions).toEqual(save.questions)
  })
  it('ファイル名は「shitteru-quest-名前-日付.json」で、使えない文字は _ にする', () => {
    const save = veteran(0)
    const named = { ...save, profile: { ...save.profile, name: 'たろう/1' } }
    expect(exportSave(named, meta).fileName).toBe('shitteru-quest-たろう_1-20261208.json')
    expect(safeFileNamePart('a:b*c?"d<e>f|g h\\i')).toBe('a_b_c__d_e_f_g_h_i')
  })

  it('BOM 付きのファイルも読める', () => {
    const save = veteran(1)
    const file = exportSave(save, meta)
    expect(parseImportText(`﻿${file.text}`, ctx)).toMatchObject({ ok: true, save })
  })
})

describe('読み込みのエラー', () => {
  it('JSON として読めない・包みが違うものは failed', () => {
    const save = veteran(0)
    for (const text of [
      '',
      '{',
      'null',
      '[]',
      JSON.stringify(save),
      JSON.stringify({ app: 'other', kind: 'save', save }),
      JSON.stringify({ app: 'shitteru-quest', kind: 'other', save }),
      JSON.stringify({ app: 'shitteru-quest', kind: 'save' }),
    ]) {
      expect(parseImportText(text, ctx)).toEqual({ ok: false, reason: 'failed' })
    }
  })

  it('新しすぎる版は newer、決まりに合わない保存データは failed', () => {
    const save = veteran(0)
    const newer = {
      app: 'shitteru-quest',
      kind: 'save',
      save: { ...save, schemaVersion: CURRENT_SCHEMA_VERSION + 1 },
    }
    expect(parseImportText(JSON.stringify(newer), ctx)).toEqual({ ok: false, reason: 'newer' })
    const badName = { ...save, profile: { ...save.profile, name: '{a|あ}' } }
    expect(parseImportText(exportSave(badName, meta).text, ctx)).toEqual({
      ok: false,
      reason: 'failed',
    })
  })

  it('大きさの上限を超えるか', () => {
    expect(isTooLarge(MAX_IMPORT_BYTES)).toBe(false)
    expect(isTooLarge(MAX_IMPORT_BYTES + 1)).toBe(true)
  })
})
