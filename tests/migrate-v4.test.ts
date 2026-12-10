// v4 → v5 の移行（M15 の D6：まもりのたて・よびなおし・ボスの ためる攻撃）。
// 見本（tests/fixtures/saves/v4）は M15 の最初に、v4 のコード（M14 の本公開と同じ）で、v2 の見本を移行して
// 遊ばせて作った（フィールド・ジャンル選択・出題中・結果表示（敵の攻撃）・勝利（レベルアップと呪文））。
// 見本そのものを正とし、作り直さない（今の版で読めなくなったら、それは家族のデータが読めなくなること）。
// - 戦闘に、たて なし・よびなおし 未使用・敵の番 0・ためていない を足す
// - 敵の攻撃のイベントに、つよい こうげき でない・たてで防いでいない を足す
// - ほかはそのまま（run も events も捨てない）

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { CURRENT_SCHEMA_VERSION } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { type ActionBody, step } from '../src/game/run.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'

const DIR = resolve('tests/fixtures/saves/v4')
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()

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

/** 場面ごとに、1手進める行動（有効なら save が変わる） */
function nextAction(save: Save): ActionBody | null {
  const battle = save.run?.battle
  if (save.run === null) return null
  if (battle === null || battle === undefined) return { type: 'advance' }
  switch (battle.phase) {
    case 'selectGenre': {
      const genre = battle.genreOptions[0]?.genre
      return genre === undefined ? null : { type: 'chooseGenre', genre }
    }
    case 'question': {
      const correct = battle.current?.question.correct
      return correct === undefined ? null : { type: 'answer', choice: correct }
    }
    default:
      return { type: 'next' }
  }
}

describe('v4 の見本を今の版（v5）で読む', () => {
  it('見本が5個ある', () => {
    expect(files).toEqual([
      'field.json',
      'question.json',
      'result-enemy-attack.json',
      'select-genre.json',
      'won-levelup-spell.json',
    ])
  })

  for (const file of files) {
    it(`${file}：v5 に移行して読め、決めた所の外は同じ。1手進められる`, () => {
      const raw = deepFreeze(load(file))
      expect(raw.schemaVersion).toBe(4)
      const decoded = decodeSave(raw, production)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      const save = decoded.save
      expect(decoded.repairs).toEqual([])
      expect(save.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)

      // 決めた所の外は同じ
      expect(save.profile).toEqual(raw.profile)
      // v6 で lastAreaId（進行中の run のエリア）を足した
      const runArea =
        isObject(raw.run) && typeof raw.run.areaId === 'string' ? raw.run.areaId : null
      expect(save.progress).toEqual({
        ...(isObject(raw.progress) ? raw.progress : {}),
        lastAreaId: runArea,
      })
      expect(save.bestiary).toEqual(raw.bestiary)
      expect(save.records).toEqual(raw.records)
      expect(save.tutorial).toEqual(raw.tutorial)
      expect(save.eventSeq).toBe(raw.eventSeq)

      // 戦闘：足した4つの外は同じ
      const rawRun = isObject(raw.run) ? raw.run : null
      if (rawRun === null || save.run === null) throw new Error('run がありません')
      const { battle: rawBattle, ...rawRunRest } = rawRun
      const { battle, ...runRest } = save.run
      expect(runRest).toEqual(rawRunRest)
      if (isObject(rawBattle)) {
        expect(battle).toEqual({
          ...rawBattle,
          shield: false,
          rerolled: false,
          enemyTurns: 0,
          charging: false,
        })
      } else {
        expect(battle).toBeNull()
      }

      // イベント：敵の攻撃に印を足した外は同じ
      const rawEvents = Array.isArray(raw.events) ? raw.events : []
      expect(save.events).toEqual(
        rawEvents.map((e) =>
          isObject(e) && e.type === 'enemyAttack'
            ? { ...e, charged: false, shielded: false, blocked: 0 }
            : e,
        ),
      )

      // 1手進められる
      const action = nextAction(save)
      if (action === null) throw new Error('進める行動がありません')
      const next = step(save, { ...action, seq: save.eventSeq }, production)
      expect(next).not.toBe(save)
    })
  }

  it('結果表示の見本には敵の攻撃が、勝利の見本にはレベルアップと呪文がある（移行の確かめが空にならない）', () => {
    const events = (file: string) => (Array.isArray(load(file).events) ? load(file).events : [])
    expect(JSON.stringify(events('result-enemy-attack.json'))).toContain('"enemyAttack"')
    const won = JSON.stringify(events('won-levelup-spell.json'))
    expect(won).toContain('"levelUp"')
    expect(won).toContain('"spellLearned"')
  })
})
