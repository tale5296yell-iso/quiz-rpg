// v10 → v11。途中のステージでは仲間の技を旧仕様で保ち、次の挑戦から新仕様を使う。

import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { exportSave, parseImportText } from '../src/db/exportImport.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { companionInfo } from '../src/game/party.ts'
import { modernSkills } from '../src/game/skillRules.ts'
import { beforeV13 } from './fixtures/beforeV13.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import {
  act,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  fresh,
  runOf,
  startAction,
  tryAct,
  turn,
  veteran,
} from './fixtures/play.ts'

const ctx = (() => {
  const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
  if (!content) throw new Error('本番コンテンツを読み込めません')
  return createGameContext(content, BALANCE)
})()

const jelly = 'kasakurage-cave'

/** 旧キノコンの準備は4正解。仲よし★2のカサクラゲはHP17、準備3正解。 */
function fieldV10() {
  const base = veteran(0, [FIRST_COMPANION, jelly])
  const save = act(
    {
      ...base,
      progress: {
        ...base.progress,
        companions: [
          { id: FIRST_COMPANION, visits: 1, exp: 0 },
          { id: jelly, visits: 2, exp: 0 },
        ],
      },
    },
    startAction(base),
    ctx,
  )
  return deepFreeze({
    ...save,
    schemaVersion: 10,
    run: {
      ...runOf(save),
      zakoIds: runOf(save).zakoIds.slice(0, 2),
      members: [
        { id: FIRST_COMPANION, hp: 24, cooldown: 4 },
        { id: jelly, hp: 17, cooldown: 3 },
      ],
    },
  })
}

function read(raw: unknown) {
  const decoded = decodeSave(raw, ctx)
  if (!decoded.ok) throw new Error(decoded.reason)
  expect(decoded.repairs).toEqual([])
  return decoded.save
}

function roundTrip(save: Save) {
  const file = exportSave(save, { exportedAt: 0, dateLabel: '20261222' })
  expect(parseImportText(file.text, ctx)).toEqual({ ok: true, save, repairs: [] })
  expect(read(JSON.parse(JSON.stringify(save)))).toEqual(save)
}

describe('仲間の技の更新 v10 → v11', () => {
  it('新規作成とステージ外の移行は新仕様。旧アプリは新版の保存を読み込まない', () => {
    const base = fresh()
    expect(base.schemaVersion).toBe(13)
    expect(modernSkills(base)).toBe(true)
    expect(read({ ...base, schemaVersion: 10 })).toEqual(base)
    expect(decodeSave(base, ctx, { current: 10 })).toEqual({ ok: false, reason: 'newerVersion' })
  })

  it('道中を読み込む段階から旧上限を使い、出題中も同じ技で再開する', () => {
    const raw = fieldV10()
    const field = read(raw)
    expect(field).toEqual({
      ...raw,
      schemaVersion: 13,
      run: { ...raw.run, legacySkills: true, legacyZakoCount: true },
    })
    expect(companionInfo(field, jelly, ctx)).toMatchObject({ art: null, maxHp: 17, cooldown: 3 })
    const file = JSON.stringify({ app: 'shitteru-quest', kind: 'save', save: raw })
    expect(parseImportText(file, ctx)).toEqual({ ok: true, save: field, repairs: [] })
    const question = choose(act(field, { type: 'advance' }, ctx), ctx)
    const { legacySkills: _old, legacyZakoCount: _count, ...run } = runOf(question)
    expect(
      read({ ...question, schemaVersion: 10, run: { ...run, battle: beforeV13(run.battle) } }),
    ).toEqual(question)
    roundTrip(question)
  })

  it('最初からやり直す・次のステージへ進む・撤退後に入ると新しいHPと準備で始める', () => {
    const field = read(fieldV10())
    const save = act(field, { type: 'advance' }, ctx)
    const run = runOf(save)
    const battle = battleOf(save)
    const restart = act(
      { ...save, run: { ...run, battle: { ...battle, phase: 'lost' } } },
      { type: 'restartStage' },
      ctx,
    )
    const next = act(
      {
        ...save,
        run: {
          ...run,
          defeatedCount: run.zakoIds.length,
          battle: { ...battle, phase: 'won', enemyHp: 0 },
        },
      },
      { type: 'nextStage' },
      ctx,
    )
    const exited = act(field, { type: 'exit' }, ctx)
    for (const started of [restart, next, enter(exited, ctx)]) {
      expect(modernSkills(started)).toBe(true)
      expect(runOf(started).members).toEqual([
        { id: FIRST_COMPANION, hp: 24, cooldown: 3 },
        { id: jelly, hp: 19, cooldown: 3 },
      ])
      roundTrip(started)
    }
  })

  it('旧仕様のぬし再挑戦・修行の続きでは旧仕様のまま回復する', () => {
    const old = read(fieldV10())
    const base = {
      ...old,
      run: null,
      progress: { ...old.progress, clearedAreaIds: ['forest'], feathers: 1 },
    }
    const index = ctx.index.areaById.get('forest')?.stages.length
    if (!index) throw new Error('森にステージがありません')
    const stage = act(base, startAction(base, 1, 'forest', index - 1), ctx)
    const boss = act(
      { ...stage, run: { ...runOf(stage), defeatedCount: runOf(stage).zakoIds.length } },
      { type: 'advance' },
      ctx,
    )
    const training = act(
      act(
        base,
        { type: 'startTraining', areaId: 'forest', seed: 1, party: base.progress.party },
        ctx,
      ),
      { type: 'advance' },
      ctx,
    )
    for (const target of [boss, training]) {
      const lost = read({
        ...target,
        schemaVersion: 10,
        run: {
          ...runOf(target),
          stageIndex: target === boss ? 4 : 0,
          members: runOf(old).members.map((m) => ({ ...m, hp: 0 })),
          battle: { ...beforeV13(battleOf(target)), phase: 'lost' },
        },
      })
      const retry = act(lost, { type: target === boss ? 'retryBoss' : 'restartStage' }, ctx)
      expect(modernSkills(retry)).toBe(false)
      expect(runOf(retry).members).toEqual(runOf(old).members)
      roundTrip(retry)

      const modernLoss = {
        ...target,
        run: {
          ...runOf(target),
          battle: { ...battleOf(target), phase: 'lost' as const },
          spellCooldowns: { mamorinotate: 2 },
          spellCuts: { mamorinotate: 4 },
        },
      }
      const newRetry = act(
        modernLoss,
        { type: target === boss ? 'retryBoss' : 'restartStage' },
        ctx,
      )
      expect(runOf(newRetry).spellCooldowns).toEqual({})
      expect(runOf(newRetry).spellCuts).toEqual({})
      roundTrip(newRetry)
    }
  })

  it('再読込・ファイル復元後も盾の短縮上限と同問の使用記録を維持する', () => {
    const base = veteran(0, [jelly, 'takumin-factory'])
    const start = enter(
      {
        ...base,
        progress: { ...base.progress, clearedAreaIds: ctx.content.areas.map((a) => a.id) },
      },
      ctx,
    )
    const pending = {
      ...start,
      run: {
        ...runOf(start),
        members: runOf(start).members.map((m) => ({ ...m, cooldown: 0 })),
        spellCooldowns: { mamorinotate: 6, iyashi: 6, attakasupu: 10 },
      },
    }
    const first = act(pending, { type: 'useSkill', companionId: jelly }, ctx)
    expect(runOf(first).spellCuts).toEqual({ mamorinotate: 4, iyashi: 2, attakasupu: 2 })
    roundTrip(first)
    const restored = read(first)
    const repair = { type: 'useSkill', companionId: 'takumin-factory' } as const
    expect(tryAct(restored, repair, ctx)).toBe(restored)
    const afterWrong = turn(restored, ctx, false)
    expect(runOf(afterWrong).spellCuts).toEqual(runOf(restored).spellCuts)
    const otherTurn = act(read(afterWrong), repair, ctx)
    expect(runOf(otherTurn).spellCooldowns).toEqual({ mamorinotate: 1, iyashi: 1, attakasupu: 5 })
    expect(runOf(otherTurn).spellCuts).toEqual({ mamorinotate: 4, iyashi: 4, attakasupu: 4 })
    roundTrip(otherTurn)
    const ready = turn(otherTurn, ctx, false)
    const shield = act(read(ready), { type: 'castSpell', spell: 'mamorinotate' }, ctx)
    expect(runOf(shield).spellCuts).toEqual({ mamorinotate: 0, iyashi: 4, attakasupu: 4 })
    roundTrip(shield)
  })

  it('旧版への新しい欄の混入・旧仕様と短縮累計の併存・不正な短縮量や技を拒む', () => {
    const raw = fieldV10()
    const latest = read(raw)
    const invalid = { ok: false, reason: 'invalid' }
    for (const extra of [{ legacySkills: true }, { spellCuts: {} }]) {
      expect(decodeSave({ ...raw, run: { ...raw.run, ...extra } }, ctx)).toEqual(invalid)
    }
    expect(decodeSave({ ...latest, run: { ...runOf(latest), spellCuts: {} } }, ctx)).toEqual(
      invalid,
    )
    for (const spellCuts of [
      { iyashi: -1 },
      { mamorinotate: 5 },
      { attakasupu: 2.5 },
      { koutai: 1 },
      { unknown: 1 },
    ]) {
      expect(decodeSave({ ...latest, run: { ...raw.run, spellCuts } }, ctx)).toEqual(invalid)
    }
  })
})
