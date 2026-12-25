// v12 → v13。起動と書き出し復元で同じ基準を使い、壊れた記録は保存先に残す。
import { describe, expect, it, vi } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { exportSave, parseImportText } from '../src/db/exportImport.ts'
import { loadSaves } from '../src/db/loadSaves.ts'
import { MIGRATIONS, migrateSave } from '../src/db/migrate.ts'
import { createMemoryStore } from '../src/db/saveStore.ts'
import { at } from '../src/game/array.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { beforeV13 } from './fixtures/beforeV13.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import { act, battleOf, choose, enter, runOf, startAction, veteran } from './fixtures/play.ts'

const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
if (!content) throw new Error('本番のコンテンツが読めません')
const ctx = createGameContext(content, BALANCE)
const wind = 'amatsubasa-skytemple',
  ice = 'shizukazuno-ice',
  shadow = 'shizumori-darkforest'
const party = [wind, ice, shadow]
const exp = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
function active(evolved: boolean) {
  const save = enter(veteran(evolved ? exp : 0, party), ctx)
  const run = runOf(save)
  let state: Save = {
    ...save,
    run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 0 })) },
  }
  for (const companionId of party) state = act(state, { type: 'useSkill', companionId }, ctx)
  return choose(state, ctx)
}
function v12(save: Save) {
  return {
    ...save,
    schemaVersion: 12,
    run: save.run && { ...save.run, battle: beforeV13(save.run.battle) },
  }
}
function file(save: unknown) {
  return JSON.stringify({ app: 'shitteru-quest', kind: 'save', save })
}
function invalid(raw: unknown) {
  expect(decodeSave(raw, ctx)).toEqual({ ok: false, reason: 'invalid' })
  expect(parseImportText(file(raw), ctx)).toEqual({ ok: false, reason: 'failed' })
}
describe('ぬしの技の保存と、v12からの移行', () => {
  it('拠点・移動中・戦闘中。未使用の3欄以外は旧版のまま', () => {
    const base = veteran(0, party)
    for (const save of [base, act(base, startAction(base), ctx), choose(enter(base, ctx), ctx)]) {
      const raw = deepFreeze(v12(save))
      const expected = { ok: true, save, repairs: [] }
      expect(decodeSave(raw, ctx)).toEqual(expected)
      expect(parseImportText(file(raw), ctx)).toEqual(expected)
    }
  })
  it('v12以前に3欄が一つでもあれば、nullでも移行前に拒否する', () => {
    const raw = v12(enter(veteran(), ctx))
    for (const schemaVersion of [7, 8, 9, 10, 11, 12])
      for (const key of ['tailwind', 'iceHeart', 'shadowHide']) {
        const mixed = {
          ...raw,
          schemaVersion,
          run: { ...raw.run, battle: { ...raw.run?.battle, [key]: null } },
        }
        expect(migrateSave(mixed, { migrations: {} })).toEqual({ ok: false, reason: 'invalid' })
        invalid(mixed)
      }
  })
  it.each([false, true])(
    '進化後=%s、発動直後の上限をそのまま復元。段を超える残数は拒否',
    (evolved) => {
      const save = active(evolved)
      const b = battleOf(save)
      const expected = { ok: true, save, repairs: [] }
      expect(decodeSave(save, ctx)).toEqual(expected)
      expect(
        parseImportText(exportSave(save, { exportedAt: 0, dateLabel: '20261222' }).text, ctx),
      ).toEqual(expected)
      for (const [key, by, max] of [
        ['tailwind', wind, evolved ? 5 : 3],
        ['iceHeart', ice, evolved ? 2 : 1],
        ['shadowHide', shadow, 2],
      ] as const) {
        expect(b[key]).toEqual({ by, left: max })
        for (const change of [
          undefined,
          { by, left: 0 },
          { by, left: -1 },
          { by, left: 1.5 },
          { by, left: max + 1 },
          { by: 'kinokon-forest', left: 1 },
          { by: by === wind ? ice : wind, left: 1 },
          { by, left: 1, extra: 0 },
        ]) {
          invalid({ ...save, run: { ...runOf(save), battle: { ...b, [key]: change } } })
        }
      }
    },
  )
  it('発動者が不在・気絶・未加入、旧技印、決着直後の効果を修復前に拒否', () => {
    const save = active(false),
      run = runOf(save),
      battle = battleOf(save)
    for (const patch of [
      { legacySkills: true },
      { members: run.members.filter((m) => m.id !== wind) },
      { members: run.members.map((m) => (m.id === ice ? { ...m, hp: 0 } : m)) },
      { battle: { ...battle, phase: 'won' } },
      { battle: { ...battle, phase: 'lost' } },
      { battle: { ...battle, phase: 'result', enemyHp: 0 } },
    ])
      invalid({ ...save, run: { ...run, ...patch } })
    invalid({
      ...save,
      progress: {
        ...save.progress,
        companions: save.progress.companions.filter((m) => m.id !== shadow),
      },
    })
  })
  it('12→13が欠番でもv7〜12・現行版・未来版・破損の原本を削除しない', async () => {
    const save = active(false)
    const rows = [
      ...[7, 8, 9, 10, 11, 12].map((schemaVersion) => ({
        ...v12(veteran()),
        schemaVersion,
        id: `v${schemaVersion}`,
      })),
      save,
      { ...save, id: 'future', schemaVersion: 14 },
      {
        ...save,
        id: 'broken',
        run: { ...runOf(save), battle: { ...battleOf(save), tailwind: { by: wind, left: 0 } } },
      },
    ]
    const store = {
      ...createMemoryStore(),
      loadAll: async () => rows,
      remove: vi.fn(async () => {}),
    }
    const { 12: _missing, ...migrations } = MIGRATIONS
    const loaded = await loadSaves(store, ctx, { migrations })
    expect(loaded.players).toEqual([save])
    expect(loaded.skippedIds).toEqual(['v7', 'v8', 'v9', 'v10', 'v11', 'v12', 'future', 'broken'])
    expect(store.remove).not.toHaveBeenCalled()
    expect((await loadSaves(store, ctx)).players.map((p) => p.id)).toContain('v12')
  })
})
