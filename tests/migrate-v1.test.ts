// v1 の保存データ（v0.1 で家族の端末に残っている形）から v2 への移行（M7 の D7）。
// 見本（tests/fixtures/saves/v1）は M7 の最初に v1 のコードで作り、その時点の SaveV1Schema と decodeSave を通した。
// v1 のスキーマはもうコードにないので、見本そのものを正とする。

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { SaveSchema } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { parseImportText } from '../src/db/exportImport.ts'
import { migrateEventV1, migrateSave } from '../src/db/migrate.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext, type GameContext } from '../src/game/context.ts'
import { playerLevel } from '../src/game/progression.ts'
import { fixtureContext } from './fixtures/content.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { type Act, act } from './fixtures/play.ts'

const DIR = resolve('tests/fixtures/saves/v1')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

const fixtures = fixtureContext('full')
const production = (() => {
  const read = readRawContent(resolve('src/data'))
  const parsed = parseContent(read.raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()
const ctxOf = (file: string): GameContext =>
  file.startsWith('production-') ? production : fixtures

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

function load(file: string): Json {
  const raw: unknown = JSON.parse(readFileSync(resolve(DIR, file), 'utf8'))
  if (!isObject(raw)) throw new Error(`オブジェクトではありません: ${file}`)
  return raw
}

/** 移行で変えると決めた所（schemaVersion・gauge・prepared・openingSpecialPending・events）を除いた写し */
function stripChanged(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const { schemaVersion: _v, events: _e, run, ...rest } = raw
  if (!isObject(run)) return { ...rest, run }
  const { gauge: _g, battle, ...runRest } = run
  if (!isObject(battle)) return { ...rest, run: { ...runRest, battle } }
  const { prepared: _p, openingSpecialPending: _o, ...battleRest } = battle
  return { ...rest, run: { ...runRest, battle: battleRest } }
}

/** その場面で有効な行動を1つ選ぶ */
function nextAction(save: ReturnType<typeof SaveSchema.parse>): Act {
  const run = save.run
  if (run === null) return { type: 'startArea', areaId: 'forest', seed: 1 }
  const battle = run.battle
  if (battle === null) return { type: 'advance' }
  switch (battle.phase) {
    case 'selectGenre':
      return { type: 'chooseGenre', genre: battle.genreOptions[0]?.genre ?? 'sansu' }
    case 'question':
      return { type: 'answer', choice: battle.current?.question.correct ?? '' }
    case 'result':
    case 'won':
      return { type: 'next' }
    case 'lost':
      return battle.isBoss ? { type: 'retryBoss' } : { type: 'restartArea' }
  }
}

describe('v1 の見本 → v2', () => {
  it('見本が13個ある', () => {
    expect(files).toHaveLength(13)
  })

  for (const file of files) {
    it(`${file}：移行・検証・修復を通り、決めた所の外は同じ。1手進められる`, () => {
      const ctx = ctxOf(file)
      const raw = deepFreeze(load(file))
      expect(raw.schemaVersion).toBe(1)

      const migrated = migrateSave(raw)
      if (!migrated.ok) throw new Error(`移行できません: ${migrated.reason}`)
      const parsed = SaveSchema.safeParse(migrated.raw)
      expect(parsed.success).toBe(true)

      const decoded = decodeSave(raw, ctx)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      // 家族の進行中のエリアが消えない（修復は何もしない）
      expect(decoded.repairs).toEqual([])

      // 決めた所の外は移行の前と同じ（経験値・レベル・クリア・記録・図鑑・連続敗北数・出題の記録・run）
      expect(stripChanged(decoded.save)).toEqual(stripChanged(raw))
      expect(playerLevel(decoded.save.progress.exp, BALANCE)).toEqual(
        playerLevel(Number(isObject(raw.progress) ? raw.progress.exp : -1), BALANCE),
      )
      // 決めた所：版、ゲージ 0、ため なし、イベントは1つずつ変換
      expect(decoded.save.schemaVersion).toBe(2)
      if (decoded.save.run !== null) {
        expect(decoded.save.run.gauge).toBe(0)
        expect(decoded.save.run.battle?.prepared ?? null).toBeNull()
      }
      const events = Array.isArray(raw.events) ? raw.events : []
      expect(decoded.save.events).toEqual(events.map(migrateEventV1))

      // 移行した save で、その場面の行動が通る
      const next = act(decoded.save, nextAction(decoded.save), ctx)
      expect(next.eventSeq).toBe(decoded.save.eventSeq + 1)
    })
  }

  it('v1 の書き出しファイルを読み込める', () => {
    const raw = load('interlude.json')
    const text = JSON.stringify({ app: 'shitteru-quest', kind: 'save', exportedAt: 0, save: raw })
    const result = parseImportText(text, fixtures)
    expect(result.ok).toBe(true)
  })
})

describe('v1 のイベントの変換（19種。M7 の D6・D7）', () => {
  const same = (event: Json) => [event, event] as const
  const cases: readonly (readonly [Json, Json])[] = [
    [
      {
        type: 'battleStart',
        monsterId: 'm',
        isBoss: true,
        isTutorial: false,
        weaknessKnown: false,
        openingSpecial: true,
      },
      {
        type: 'battleStart',
        monsterId: 'm',
        isBoss: true,
        isTutorial: false,
        weaknessKnown: false,
      },
    ],
    same({ type: 'questionShown', genre: 'ikimono', drawnStars: 2, stars: 2 }),
    same({ type: 'answered', correct: true, choice: 'a', correctChoice: 'a', comboAfter: 3 }),
    [
      {
        type: 'playerAttack',
        damage: 4,
        kind: 'normal',
        weakness: true,
        opening: false,
        enemyHpAfter: 1,
        finishing: false,
      },
      {
        type: 'playerAttack',
        damage: 4,
        kind: 'normal',
        weakness: true,
        enemyHpAfter: 1,
        finishing: false,
      },
    ],
    [
      {
        type: 'playerAttack',
        damage: 6,
        kind: 'super',
        weakness: false,
        opening: false,
        enemyHpAfter: 0,
        finishing: true,
      },
      {
        type: 'playerAttack',
        damage: 6,
        kind: 'special',
        weakness: false,
        enemyHpAfter: 0,
        finishing: true,
      },
    ],
    same({ type: 'weaknessRevealed', by: 'answer' }),
    same({ type: 'enemyAttack', damage: 3, hpAfter: 0, fatal: true }),
    same({ type: 'comboReset', previous: 4 }),
    same({ type: 'tip', tip: 'healIntro' }),
    same({ type: 'spellCast', spell: 'iyashi', healed: 5 }),
    same({ type: 'spellCast', spell: 'miyaburu', genre: 'rika' }),
    same({ type: 'spellCast', spell: 'futatsukeshi', removed: ['b', 'c'] }),
    same({ type: 'genreOptionsRefreshed' }),
    same({ type: 'enemyDefeated', monsterId: 'm' }),
    same({ type: 'playerDefeated' }),
    same({ type: 'expGained', amount: 5, reason: 'victory' }),
    same({ type: 'levelUp', from: 1, to: 2, maxHpGain: 3, maxMpGain: 1 }),
    same({ type: 'spellLearned', spell: 'miyaburu' }),
    same({ type: 'areaCleared', areaId: 'forest', firstClear: true, newRecords: ['bestCombo'] }),
  ]

  it('表のとおりに変換し、v2 のイベントとして検証を通る', () => {
    expect(cases).toHaveLength(19)
    for (const [v1, v2] of cases) {
      expect(migrateEventV1(deepFreeze(v1))).toEqual(v2)
      const save = SaveSchema.shape.events.safeParse([v2])
      expect(save.success).toBe(true)
    }
  })
})
