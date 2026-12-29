// v9 → v10。攻撃力と敵HPを変えても、中断した戦闘の進行と敗北時の経験値を保つ。

import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { BattleState, Save } from '../src/data/saveSchema.ts'
import { createSaveDb } from '../src/db/db.ts'
import { decodeSave } from '../src/db/decode.ts'
import { exportSave, parseImportText } from '../src/db/exportImport.ts'
import { loadSaves } from '../src/db/loadSaves.ts'
import { migrateSave } from '../src/db/migrate.ts'
import { V9_TO_V10 } from '../src/db/migrationStatsV9.ts'
import { openSaveStore } from '../src/db/saveStore.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { battleMaxHp, enemyStats } from '../src/game/enemy.ts'
import { DIFFICULTIES } from '../src/game/types.ts'
import { outcomeView } from '../src/ui/view/outcomeView.ts'
import { beforeV13 } from './fixtures/beforeV13.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import {
  act,
  answerWrong,
  battleOf,
  choose,
  enter,
  fresh,
  runOf,
  tryAct,
  veteran,
} from './fixtures/play.ts'

const ctx = (() => {
  const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
  if (!content) throw new Error('本番コンテンツを読み込めません')
  return createGameContext(content, BALANCE)
})()

function read(raw: unknown, clamped = false): Save {
  const result = decodeSave(raw, ctx)
  if (!result.ok) throw new Error(result.reason)
  expect(result.repairs).toEqual(clamped ? ['enemyHpClamped'] : [])
  return result.save
}

function patch(save: Save, change: Partial<BattleState>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...change } } }
}

function old(save: Save) {
  const { legacySkills: _legacy, legacyZakoCount: _count, spellCuts: _cuts, ...run } = runOf(save)
  // この見本は森・洞窟の第1面（旧2戦）か、図書館・火山の最終面（旧7面目）。
  const battle = beforeV13(run.battle)
  const boss = run.areaId === 'library' || run.areaId === 'volcano'
  return {
    ...save,
    schemaVersion: 9,
    progress: boss ? { ...save.progress, reachedStage: { [run.areaId]: 6 } } : save.progress,
    run: boss
      ? { ...run, battle, stageIndex: 6 }
      : { ...run, battle, zakoIds: run.zakoIds.slice(0, 2) },
  }
}

// ゴウエンに最後の1匹を倒され、答えの結果を表示しているところ。設定はのんびりに切替済み。
function defeated(id = 'kinokon-forest', areaId = 'volcano'): Save {
  const area = ctx.index.areaById.get(areaId)
  if (!area) throw new Error(areaId)
  const base = veteran(0, [id])
  const start = enter(
    {
      ...base,
      profile: { ...base.profile, difficulty: 'normal' },
      progress: {
        ...base.progress,
        companions: [...base.progress.companions, { id: 'mokomoko-forest', visits: 1, exp: 0 }],
        clearedAreaIds: ctx.content.areas.map((a) => a.id).filter((k) => k !== area.id),
        reachedStage: { [area.id]: area.stages.length - 1 },
      },
    },
    ctx,
    5,
    area.id,
    area.stages.length - 1,
  )
  const run = runOf(start)
  const boss = act(
    {
      ...start,
      run: {
        ...run,
        defeatedCount: run.zakoIds.length,
        battle: null,
        members: run.members.map((m) => ({ ...m, hp: 1 })),
      },
    },
    { type: 'advance' },
    ctx,
  )
  const down = answerWrong(choose(boss, ctx), ctx)
  expect(battleOf(down)).toMatchObject({ phase: 'result', monsterId: area.bossId })
  expect(runOf(down).members[0]?.hp).toBe(0)
  return patch({ ...down, profile: base.profile }, { enemyHp: 123, damageDealt: 246 })
}

describe('v9 → v10 の途中セーブ', () => {
  it('固定表を140体×全難易度で照合する。旧最大HP候補は各版の値を受け付ける', () => {
    // 移行先は当時の v10 の倍率・ぬしHPで照合する。
    const v10Balance = {
      ...BALANCE,
      enemyScale: { ...BALANCE.enemyScale, relaxed: { hp: 1, attack: 1 } },
    }
    // 試作版の新しい値は level-enemies.test.ts で全難易度を別に検査する。
    const v10Hp = new Map([
      ['kumagon-forest', { relaxed: 40, normal: 86, challenge: 96 }],
      ['oodakon-cave', { relaxed: 165, normal: 249, challenge: 275 }],
      ['shishiou-ruins', { relaxed: 181, normal: 306, challenge: 326 }],
      ['kabaron-fruit', { relaxed: 270, normal: 460, challenge: 492 }],
      ['yukiosa-snow', { relaxed: 305, normal: 525, challenge: 594 }],
      ['mikeondo-festival', { relaxed: 428, normal: 851, challenge: 981 }],
      ['takumin-factory', { relaxed: 532, normal: 1058, challenge: 1213 }],
      ['tenmon-observatory', { relaxed: 750, normal: 1600, challenge: 1736 }],
      ['shokan-library', { relaxed: 892, normal: 1930, challenge: 2037 }],
      ['gouen-volcano', { relaxed: 1121, normal: 2288, challenge: 2794 }],
    ])
    expect(Object.keys(V9_TO_V10)).toHaveLength(140)
    for (const [monsterId, [oldBases, relaxed, normal, challenge, exp]] of Object.entries(
      V9_TO_V10,
    )) {
      const monster = ctx.index.monsterById.get(monsterId)
      if (!monster) throw new Error(monsterId)
      const isBoss = ctx.content.areas.some((a) => a.bossId === monsterId)
      expect(exp).toBe(isBoss ? monster.exp : undefined)
      expect(oldBases).toContain(monster.hp)
      for (const difficulty of DIFFICULTIES) {
        const max =
          v10Hp.get(monsterId)?.[difficulty] ?? enemyStats(monster, difficulty, v10Balance).hp
        expect({ relaxed, normal, challenge }[difficulty], monsterId).toBe(max)
        for (const base of oldBases) {
          const oldMax = Math.ceil(base * { relaxed: 1, normal: 1.5, challenge: 1.8 }[difficulty])
          const enemyHp = Math.ceil(oldMax / 2)
          const battle = {
            monsterId,
            difficulty,
            isBoss,
            isTutorial: false,
            phase: 'question',
            enemyHp,
            damageDealt: oldMax - enemyHp,
          }
          const hp = Math.max(1, Math.round((max * enemyHp) / oldMax))
          expect(migrateSave({ schemaVersion: 9, run: { battle } })).toMatchObject({
            ok: true,
            raw: { schemaVersion: 13, run: { battle: { enemyHp: hp, damageDealt: max - hp } } },
          })
        }
      }
    }
  })

  it('旧トゲポンの最大18と13を区別し、残HP1で勝手に撃破しない', () => {
    for (const [enemyHp, damageDealt, hp] of [
      [12, 6, 16],
      [12, 1, 22],
      [1, 17, 1],
    ] as const) {
      const battle = {
        monsterId: 'togepon-ruins',
        difficulty: 'relaxed',
        isTutorial: false,
        isBoss: false,
        phase: 'question',
        enemyHp,
        damageDealt,
      }
      expect(migrateSave({ schemaVersion: 9, run: { battle } })).toMatchObject({
        ok: true,
        raw: { run: { battle: { enemyHp: hp, damageDealt: 24 - hp } } },
      })
    }
  })

  it('旧版で敵の残HPだけ切り詰めて再保存した後も、修復後の残り割合で再開する', () => {
    const start = veteran()
    const cave = enter(
      {
        ...start,
        progress: { ...start.progress, clearedAreaIds: ['forest'] },
      },
      ctx,
      1,
      'cave',
    )
    expect(battleOf(cave).monsterId).toBe('fugutto-cave')
    // v7で18から1削り、旧版の修復で17→13。累積1は残る。再開後にさらに3削った場合も含む。
    for (const [enemyHp, damageDealt, hp] of [
      [13, 1, 19],
      [10, 4, 15],
    ] as const) {
      const raw = deepFreeze(old(patch(cave, { enemyHp, damageDealt })))
      // v10への移行後、現在ののんびりの上限（19×0.82切り上げ）だけを適用する。
      const restored = read(raw, hp > 16)
      expect(battleOf(restored)).toMatchObject({ enemyHp: Math.min(16, hp), damageDealt: 19 - hp })
      expect(read(restored)).toEqual(restored)
      const file = JSON.stringify({ app: 'shitteru-quest', kind: 'save', save: raw })
      expect(parseImportText(file, ctx)).toEqual({
        ok: true,
        save: restored,
        repairs: hp > 16 ? ['enemyHpClamped'] : [],
      })
    }
    for (const [enemyHp, damageDealt] of [
      [14, 1],
      [13, 6],
      [11, 1],
    ] as const) {
      expect(decodeSave(old(patch(cave, { enemyHp, damageDealt })), ctx)).toEqual({
        ok: false,
        reason: 'invalid',
      })
    }
  })

  it('図書館の旧ぬしの修復は未付与の経験値も一度だけ引き継ぐ', () => {
    const down = defeated('kinokon-forest', 'library')
    // ふつうで360→330へ変更。既に6削ってから修復され、さらに30削って敗北。
    const restored = read(old(patch(down, { enemyHp: 300, damageDealt: 36 })))
    expect(battleOf(restored)).toMatchObject({
      enemyHp: Math.round((1930 * 300) / 330),
      legacyDefeatExp: 20,
    })
    const lost = act(read(restored), { type: 'next' }, ctx)
    expect(lost.progress.companions[0]?.exp).toBe(20)
    expect(battleOf(lost)).not.toHaveProperty('legacyDefeatExp')
    expect(decodeSave(patch(restored, { legacyDefeatExp: 35 }), ctx).ok).toBe(false)
    // 修復前に29削り、修復後の330から329削った極端な場合。これを超える累積は生じない。
    const last = read(old(patch(down, { enemyHp: 1, damageDealt: 358 })))
    expect(battleOf(last).legacyDefeatExp).toBe(206)
    expect(read(last)).toEqual(last)
    expect(decodeSave(patch(last, { legacyDefeatExp: 207 }), ctx).ok).toBe(false)
  })

  it('知恵比べと撃破済みの残数、問題、答え、乱数は変えない', () => {
    const tutorial = choose(enter(fresh(), ctx), ctx)
    const won = patch(defeated(), { enemyHp: 0, damageDealt: 375, phase: 'won' })
    for (const save of [tutorial, won]) {
      expect(read(old(save))).toEqual({
        ...save,
        run: {
          ...runOf(save),
          zakoIds: old(save).run.zakoIds,
          legacySkills: true,
          legacyZakoCount: true,
        },
      })
    }
    const question = choose(enter(veteran(), ctx), ctx)
    const monster = ctx.index.monsterById.get(battleOf(question).monsterId)
    if (!monster) throw new Error('相手がいません')
    expect(
      read(old(patch(question, { enemyHp: monster.hp })), battleOf(question).enemyHp < monster.hp),
    ).toEqual({
      ...question,
      run: {
        ...runOf(question),
        zakoIds: runOf(question).zakoIds.slice(0, 2),
        legacySkills: true,
        legacyZakoCount: true,
      },
    })
  })

  it('全員気絶の結果で閉じても旧経験値を［次へ］で1度だけ配る。設定より戦闘開始時の難易度を使う', () => {
    const raw = deepFreeze(old(defeated()))
    const save = read(raw)
    expect(battleOf(save)).toEqual({
      ...raw.run?.battle,
      tailwind: null,
      iceHeart: null,
      shadowHide: null,
      enemyHp: 763,
      damageDealt: 1525,
      legacyDefeatExp: 140,
    })
    expect(read(raw)).toEqual(save)
    const restored = read(JSON.parse(JSON.stringify(save)))
    expect(restored).toEqual(save)
    const lost = act(restored, { type: 'next' }, ctx)
    expect(battleOf(lost).phase).toBe('lost')
    expect(battleOf(lost)).not.toHaveProperty('legacyDefeatExp')
    expect(lost.progress.companions.map((c) => c.exp)).toEqual([140, 70])
    expect(lost.events.some((e) => e.type === 'levelUp')).toBe(true)
    expect(tryAct(read(lost), { type: 'next' }, ctx)).toEqual(lost)
    const alreadyLost = read(old(patch(lost, { enemyHp: 123, damageDealt: 246 })))
    expect(alreadyLost).toEqual(lost)
    expect(
      battleOf(act(act(alreadyLost, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx)),
    ).not.toHaveProperty('legacyDefeatExp')
  })

  it('のんびりで調整前の戦闘を再開すると、割合と敗北経験値を保ち、再戦から新しいHPになる', () => {
    const down = defeated()
    const save = read(patch(down, { difficulty: 'relaxed', enemyHp: 66, damageDealt: 640 }))
    const lost = act(read(save), { type: 'next' }, ctx)
    expect(outcomeView(lost, ctx)?.dealtRatio).toBeCloseTo(640 / 706)
    expect(lost.progress.companions[0]?.exp).toBe(190)
    // 旧HP1177から7削った後、前版で残HPだけが706に切り詰められた戦闘。
    const capped = read(patch(down, { difficulty: 'relaxed', enemyHp: 706, damageDealt: 7 }))
    const after = act(capped, { type: 'next' }, ctx)
    expect(outcomeView(after, ctx)?.dealtRatio).toBeCloseTo(7 / 713)
    expect(after.progress.companions[0]?.exp).toBe(2)
    const retry = act(act(lost, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx)
    expect(battleOf(retry).enemyHp).toBe(870)
    const recent = read(patch(down, { difficulty: 'relaxed', enemyHp: 101, damageDealt: 640 }))
    const recentLost = act(recent, { type: 'next' }, ctx)
    expect(outcomeView(recentLost, ctx)?.dealtRatio).toBeCloseTo(640 / 741)
    expect(recentLost.progress.companions[0]?.exp).toBe(181)
    const boss = ctx.index.monsterById.get('gouen-volcano')
    if (!boss) throw new Error('ゴウエンがいません')
    expect(battleMaxHp(boss, { ...battleOf(save), damageDealt: 1 }, BALANCE)).toBe(706)
  })

  it('さらに古い魔王戦でも前版の最大HPを下限にして割合と経験値を維持する', () => {
    const down = defeated('kinokon-forest', 'castle')
    for (const enemyHp of [1119, 1300]) {
      const save = read(patch(down, { difficulty: 'relaxed', enemyHp, damageDealt: 181 }))
      const lost = act(save, { type: 'next' }, ctx)
      expect(outcomeView(lost, ctx)?.dealtRatio).toBeCloseTo((1650 - enemyHp) / 1650)
      expect(lost.progress.companions[0]?.exp).toBe(38)
    }
  })

  it('旧のんびりの全滅直後を保存し直しても読み込めて、以前の割合で1度だけ経験値を配る', () => {
    const down = defeated()
    for (const [hp, damage] of [
      [246, 0],
      [205, 41],
    ] as const) {
      const save = read(
        old(patch(down, { difficulty: 'relaxed', enemyHp: hp, damageDealt: damage })),
      )
      const restored = read(JSON.parse(JSON.stringify(save)))
      expect(restored).toEqual(save)
      const lost = act(restored, { type: 'next' }, ctx)
      expect(battleOf(lost)).not.toHaveProperty('legacyDefeatExp')
      expect(lost.progress.companions[0]?.exp).toBe(Math.floor((210 * damage) / 246))
      expect(tryAct(read(lost), { type: 'next' }, ctx)).toEqual(lost)
    }
    for (const damage of [1000, 100]) {
      const save = read(
        patch(down, { difficulty: 'relaxed', enemyHp: 1177 - damage, damageDealt: damage }),
      )
      const lost = act(read(save), { type: 'next' }, ctx)
      expect(outcomeView(lost, ctx)?.dealtRatio).toBeCloseTo(damage / 1177)
      expect(lost.progress.companions[0]?.exp).toBe(Math.floor((210 * damage) / 1177))
      expect(tryAct(read(lost), { type: 'next' }, ctx)).toEqual(lost)
    }
  })

  it('旧経験値0と、けいけんアップ・控えの配分を維持する', () => {
    const save = defeated('shinjun-cave')
    const lost = act(read(old(save)), { type: 'next' }, ctx)
    expect(lost.progress.companions.map((c) => c.exp)).toEqual([168, 84])
    const noHit = read(old(patch(save, { enemyHp: 369, damageDealt: 0 })))
    expect(battleOf(noHit).legacyDefeatExp).toBe(0)
    expect(act(noHit, { type: 'next' }, ctx).progress.companions.map((c) => c.exp)).toEqual([0, 0])
  })

  it('不明なHP・敵と、不正な経験値や状態を保留する', () => {
    const raw = defeated()
    const converted = read(old(raw))
    for (const invalid of [
      old(patch(raw, { enemyHp: 120 })),
      old(patch(raw, { monsterId: 'missing' })),
      old(patch(raw, { legacyDefeatExp: 140 })),
      patch(converted, { legacyDefeatExp: 141 }),
      patch(converted, { legacyDefeatExp: 211 }),
      patch(converted, { legacyDefeatExp: 1.25 }),
      patch(converted, { legacyDefeatExp: -1 }),
      patch(converted, { phase: 'lost' }),
      patch(converted, { isBoss: false }),
      {
        ...converted,
        run: {
          ...runOf(converted),
          members: runOf(converted).members.map((m) => ({ ...m, hp: 1 })),
        },
      },
    ])
      expect(decodeSave(invalid, ctx)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('端末・ファイルともに未対応の原本を保持し、他のプレイヤーは読み込む。旧版から新版は読まない', async () => {
    const save = defeated()
    const ok = old(save)
    const bad = { ...old(patch(save, { damageDealt: 1 })), id: 'unknown' }
    const opts = { dbName: 'migration-test', indexedDB: new IDBFactory(), IDBKeyRange }
    const direct = createSaveDb(opts.dbName, opts)
    await direct.dexie.table<unknown, string>('saves').bulkPut([ok, bad])
    direct.dexie.close()
    const store = await openSaveStore(opts)
    expect(store.kind).toBe('indexeddb')
    const loaded = await loadSaves(store, ctx)
    expect(loaded.players).toEqual([read(ok)])
    expect(loaded.skippedIds).toEqual(['unknown'])
    expect(await store.loadAll()).toEqual(expect.arrayContaining([ok, bad]))
    const lost = act(read(ok), { type: 'next' }, ctx)
    await store.put(lost)
    store.close()
    const reopened = await openSaveStore(opts)
    expect((await loadSaves(reopened, ctx)).players).toEqual([lost])
    expect(await reopened.loadAll()).toEqual(expect.arrayContaining([lost, bad]))
    reopened.close()
    const text = (raw: unknown) =>
      JSON.stringify({ app: 'shitteru-quest', kind: 'save', save: raw })
    expect(parseImportText(text(ok), ctx)).toEqual({ ok: true, save: read(ok), repairs: [] })
    expect(parseImportText(text(bad), ctx)).toEqual({ ok: false, reason: 'failed' })
    expect(decodeSave(read(ok), ctx, { current: 9 })).toEqual({ ok: false, reason: 'newerVersion' })
    const file = exportSave(read(ok), { exportedAt: 1, dateLabel: '20261221' })
    expect(parseImportText(file.text, ctx)).toEqual({ ok: true, save: read(ok), repairs: [] })
  })
})
