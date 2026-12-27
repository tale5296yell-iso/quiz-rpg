// v8 → v9 の移行（M21 の D7：修行）。金の はね 0・進行中の run は いつものステージ。
// v8 の見本（tests/fixtures/saves/v8）は、M21 の最初に、v7 の見本を そのときのコード（v8）で移して作ったもの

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

const DIR = resolve('tests/fixtures/saves/v8')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

describe('v8 → v9（M21）', () => {
  it('今の版は 13。v8 の見本が3つある', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(13)
    expect(files).toHaveLength(3)
  })

  for (const file of files) {
    it(`${file}：今の版で読め、新しい欄・敵HPの補正・終了した出題の更新以外は変わらない`, () => {
      const raw = deepFreeze(JSON.parse(readFileSync(resolve(DIR, file), 'utf8')))
      const decoded = decodeSave(raw, production)
      if (!decoded.ok) throw new Error(`読めません: ${decoded.reason}`)
      const save = decoded.save
      const swapped = file === 'question.json'
      if (swapped) {
        const battle = save.run?.battle
        expect(battle?.current?.question.genre).toBe('ikimono')
        expect(battle?.current?.drawnStars).toBe(3)
        expect(battle?.genreOptions).toEqual([
          { genre: 'ikimono', stars: 3 },
          ...raw.run.battle.genreOptions.slice(1),
        ])
        expect(save.questions.stats['nazonazo-0177']).toEqual(raw.questions.stats['nazonazo-0177'])
        expect(save.events).toEqual([{ ...raw.events[0], genre: 'ikimono' }])
        expect(decodeSave(save, production)).toEqual({ ok: true, save, repairs: [] })
      }
      expect(save).toEqual({
        ...raw,
        ...(swapped ? { events: save.events, questions: save.questions } : {}),
        schemaVersion: 13,
        progress: { ...raw.progress, feathers: 0 },
        run:
          raw.run === null
            ? null
            : {
                ...raw.run,
                ...(swapped
                  ? { rngState: save.run?.rngState, recentQuestionIds: save.run?.recentQuestionIds }
                  : {}),
                battle:
                  raw.run.battle === null
                    ? null
                    : {
                        ...raw.run.battle,
                        ...(swapped
                          ? {
                              current: save.run?.battle?.current,
                              genreOptions: save.run?.battle?.genreOptions,
                            }
                          : {}),
                        enemyHp: Math.min(5, raw.run.battle.enemyHp),
                        tailwind: null,
                        iceHeart: null,
                        shadowHide: null,
                      },
                mode: 'stage',
                legacySkills: true,
                legacyZakoCount: true,
              },
      })
    })
  }

  it('run や progress が壊れていても例外にしない', () => {
    const migrate = MIGRATIONS[8]
    if (migrate === undefined) throw new Error('MIGRATIONS[8] がありません')
    expect(migrate({ schemaVersion: 8, run: 3, progress: null })).toEqual({
      schemaVersion: 9,
      run: 3,
      progress: null,
    })
  })
})
