// 保存データの移行（design.md 8.9、M4 の 2.3）。純粋関数。
// schemaVersion を見て、1段ずつ新しい形に変える。
// 形を変えるときは、CURRENT_SCHEMA_VERSION を上げ、MIGRATIONS[旧版] に「旧版 → 旧版+1」の関数を足し、テストを加える。
// 移行の関数は unknown を受け取って unknown を返す（結果は、この後で Zod が検証する）。入力は書き換えない。
// v2 は M12 で公開して確定した。v3 は M13 の仮公開（2026-12-09、版 a8e5f4e5）で家族の端末に入りうるので確定した。
// v4（M13 のミッション）も M13 の2回目の仮公開（2026-12-09、版 a6ab8763）で家族の端末に入りうるので確定した。
// v5（M15：まもりのたて・よびなおし・ボスの ためる攻撃）は M15 の仮公開で確定した。
// v6（M16 の実機の指摘：最後に入ったエリア）は、仮公開したら確定する。その後に形を変えるときは
// v7 に上げ、MIGRATIONS[6] とテストを足す。

import { migrateV9toV10 } from './migrateV9.ts'
import { migrateV11toV12 } from './migrateV11.ts'

/** 今のアプリが書く保存データの版（saveSchema.ts の schemaVersion と同じ） */
// v6 → v7（M19 の仲間が戦う形）は移行しない（M19 の N14、いその決定 2026-12-11。今は いそ のテストプレイだけ）。
// v6 以前の保存は「読めない保存データ」になる（消さない）。家族の端末の v6 も移行しない（M20 の P3、いその決定 2026-12-11：作り直してもらう）。
// v7 → v8（M20 の呼び笛）は移行する（いその手元と仮公開の URL に v7 の保存がある）
// v8 → v9（M21 の修行）は移行する
// v9 → v10 は戦闘中の敵HPと、全滅直後に未付与の経験値を移す
// v10 → v11 は進行中のステージと修行だけ旧スキルで続ける
// v11 → v12 は92面版へ進行・記録・既読印を移し、進行中の敵の並びを保持する
// v12 → v13 は進行中の戦闘にぬしの技の残数を加える
// v13 → v14 はシャッフル札と出題中のボーナス印を任意にする
export const CURRENT_SCHEMA_VERSION = 14

export type Migration = (raw: unknown) => unknown

/** MIGRATIONS[from]：from 版を from+1 版に変える */
export type MigrationTable = Readonly<Record<number, Migration>>

type Json = Record<string, unknown>

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** オブジェクトから、指定したキーを除いた写し */
function omit(value: Json, keys: readonly string[]): Json {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)))
}

/**
 * v1 のイベントを v2 の形にする（M7 の D7 の表）。
 * battleStart の openingSpecial と、playerAttack の opening を削る。超必殺技（super）は ひっさつ（special）に
 */
export function migrateEventV1(event: unknown): unknown {
  if (!isObject(event)) return event
  if (event.type === 'battleStart') return omit(event, ['openingSpecial'])
  if (event.type === 'playerAttack') {
    const rest = omit(event, ['opening'])
    return rest.kind === 'super' ? { ...rest, kind: 'special' } : rest
  }
  return event
}

/**
 * v1 → v2（M7：ひっさつ を自分で放つ形、ひのたま、フィールド）。
 * run に gauge: 0、battle の openingSpecialPending を prepared: null に。新しい状態の初期値は BALANCE を読まない。
 * 先制必殺技が残っていたボス戦は、権利がなくなる（許容する）
 */
function migrateV1toV2(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const run = raw.run
  const nextRun = isObject(run)
    ? {
        ...run,
        gauge: 0,
        battle: isObject(run.battle)
          ? { ...omit(run.battle, ['openingSpecialPending']), prepared: null }
          : run.battle,
      }
    : run
  return {
    ...raw,
    schemaVersion: 2,
    run: nextRun,
    events: Array.isArray(raw.events) ? raw.events.map(migrateEventV1) : raw.events,
  }
}

/** v2 のエリアの記録（{ clears, bestCombo, fewestQuestions, noDamageClear }）を v3 の形にする */
function migrateRecordV2(record: unknown): unknown {
  if (!isObject(record)) return record
  return {
    clears: record.clears,
    stages: {},
    // 今の記録はボスのステージの記録に移す。最少問題数は新しいルールで届かないので取り直す（M13 の D2）
    boss: {
      clears: record.clears,
      bestCombo: record.bestCombo,
      fewestQuestions: null,
      noDamageClear: record.noDamageClear,
    },
  }
}

/**
 * v2 → v3（M13：エリアの中のステージ）。コンテンツを見ずに書ける形にした（M13 の D2）。
 * reachedStage は空（クリア済みのエリアは計算で全ステージ）。記録はボスのステージの枠へ（最少問題数は null）。
 * 進行中の run は捨てる（地図から入り直すと、ステージ一覧で一番奥が選ばれている）。run を捨てるので events も空に
 */
function migrateV2toV3(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const progress = isObject(raw.progress) ? { ...raw.progress, reachedStage: {} } : raw.progress
  const records = isObject(raw.records)
    ? Object.fromEntries(Object.entries(raw.records).map(([id, r]) => [id, migrateRecordV2(r)]))
    : raw.records
  return { ...raw, schemaVersion: 3, progress, records, run: null, events: [] }
}

/** v3 のステージの記録に、ミッションの王冠（まだ 1つも取っていない）を足す */
function migrateStageRecordV3(record: unknown): unknown {
  return isObject(record) ? { ...record, missions: [] } : record
}

/** v3 のクリアのイベントに、新しく取った王冠（なし）を足す */
function migrateEventV3(event: unknown): unknown {
  return isObject(event) && (event.type === 'stageCleared' || event.type === 'areaCleared')
    ? { ...event, newMissions: [] }
    : event
}

/**
 * v3 → v4（M13 のミッション。王冠3つ）。コンテンツを見ずに書ける形にした。
 * 記録の王冠は「まだ」（「○問 以内」の王冠は、画面が最少問題数からも出す）。
 * 進行中の run には、このステージで答えた問題の記録（空）を足す（v3 は記録していないので、ここからの分で判定する）。
 * クリアのイベントには、新しく取った王冠（なし）を足す
 */
function migrateV3toV4(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const records = isObject(raw.records)
    ? Object.fromEntries(
        Object.entries(raw.records).map(([id, r]) => [
          id,
          isObject(r)
            ? {
                ...r,
                stages: isObject(r.stages)
                  ? Object.fromEntries(
                      Object.entries(r.stages).map(([k, s]) => [k, migrateStageRecordV3(s)]),
                    )
                  : r.stages,
                boss: migrateStageRecordV3(r.boss),
              }
            : r,
        ]),
      )
    : raw.records
  const run = isObject(raw.run) ? { ...raw.run, stageAnswers: [] } : raw.run
  const events = Array.isArray(raw.events) ? raw.events.map(migrateEventV3) : raw.events
  return { ...raw, schemaVersion: 4, records, run, events }
}

/** v4 の敵の攻撃のイベントに、つよい こうげき・たての印（なし）を足す（M15 の D6） */
function migrateEventV4(event: unknown): unknown {
  return isObject(event) && event.type === 'enemyAttack'
    ? { ...event, charged: false, shielded: false, blocked: 0 }
    : event
}

/**
 * v4 → v5（M15：まもりのたて・よびなおし・ボスの ためる攻撃）。コンテンツを見ずに書ける形。
 * 戦闘には、たて なし・よびなおし 未使用・敵の番 0・ためていない を足す（v4 の戦闘のボスは森で、ためる攻撃がない）。
 * 敵の攻撃のイベントには、つよい こうげき でない・たてで防いでいない を足す（イベントは strictObject なので埋める）
 */
function migrateV4toV5(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const run = isObject(raw.run)
    ? {
        ...raw.run,
        battle: isObject(raw.run.battle)
          ? { ...raw.run.battle, shield: false, rerolled: false, enemyTurns: 0, charging: false }
          : raw.run.battle,
      }
    : raw.run
  const events = Array.isArray(raw.events) ? raw.events.map(migrateEventV4) : raw.events
  return { ...raw, schemaVersion: 5, run, events }
}

/**
 * v5 → v6（M16 の実機の指摘：地図の いまここ を「最後に入ったエリア」に）。進み具合に lastAreaId を足す。
 * 進行中の run があればそのエリア、なければ null（null のときの いまここ は今までの決め方のまま）
 */
function migrateV5toV6(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const lastAreaId = isObject(raw.run) && typeof raw.run.areaId === 'string' ? raw.run.areaId : null
  const progress = isObject(raw.progress) ? { ...raw.progress, lastAreaId } : raw.progress
  return { ...raw, schemaVersion: 6, progress }
}

/**
 * v7 → v8（M20 の呼び笛）。かけら 0、笛は まだ もらっていない（次に地図を開くと母の窓が出る）、天井は空、
 * 仲間の来た回数は 1、戦闘の途中なら この戦闘の かけら 0。BALANCE もコンテンツも読まない
 */
function migrateV7toV8(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const progress = isObject(raw.progress)
    ? {
        ...raw.progress,
        shards: 0,
        whistle: { given: false, pity: {} },
        companions: Array.isArray(raw.progress.companions)
          ? raw.progress.companions.map((c) => (isObject(c) ? { ...c, visits: 1 } : c))
          : raw.progress.companions,
      }
    : raw.progress
  const run = isObject(raw.run)
    ? {
        ...raw.run,
        stageShards: 0,
        battle: isObject(raw.run.battle) ? { ...raw.run.battle, shardsGained: 0 } : raw.run.battle,
      }
    : raw.run
  return { ...raw, schemaVersion: 8, progress, run }
}

/** v8 → v9（M21 の修行）。金の はね 0、進行中の run は いつものステージ。BALANCE もコンテンツも読まない */
function migrateV8toV9(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const progress = isObject(raw.progress) ? { ...raw.progress, feathers: 0 } : raw.progress
  const run = isObject(raw.run) ? { ...raw.run, mode: 'stage' } : raw.run
  return { ...raw, schemaVersion: 9, progress, run }
}

/** v10 → v11。戦闘の間にある道中も、HP・待ちの上限を補正する前に旧仕様と識別する */
function migrateV10toV11(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const run = raw.run
  if (!isObject(run)) return { ...raw, schemaVersion: 11 }
  if ('legacySkills' in run || 'spellCuts' in run) throw new Error('旧版にない仲間の技の指定')
  return { ...raw, schemaVersion: 11, run: { ...run, legacySkills: true } }
}

// v12 → v13。道中・戦闘外では版だけを更新する。旧版に新しい効果を混ぜて持ち込ませない。
function migrateV12toV13(raw: unknown): unknown {
  if (!isObject(raw)) return raw
  const run = raw.run
  const next = { ...raw, schemaVersion: 13 }
  if (!isObject(run) || !isObject(run.battle)) return next
  const battle = run.battle
  return {
    ...next,
    run: { ...run, battle: { ...battle, tailwind: null, iceHeart: null, shadowHide: null } },
  }
}

/** v13 → v14。旧版の札と出題中の問題はすべて通常扱い。任意の欄は足さない */
function migrateV13toV14(raw: unknown): unknown {
  return isObject(raw) ? { ...raw, schemaVersion: 14 } : raw
}

export const MIGRATIONS: MigrationTable = {
  1: migrateV1toV2,
  2: migrateV2toV3,
  3: migrateV3toV4,
  4: migrateV4toV5,
  5: migrateV5toV6,
  // 6 → 7 は作らない（M19 の N14・M20 の P3）
  7: migrateV7toV8,
  8: migrateV8toV9,
  9: migrateV9toV10,
  10: migrateV10toV11,
  11: migrateV11toV12,
  12: migrateV12toV13,
  13: migrateV13toV14,
}

export type MigrateFailure = 'notObject' | 'noVersion' | 'newerVersion' | 'noMigration' | 'invalid'

export type MigrateResult =
  | { readonly ok: true; readonly raw: unknown }
  | { readonly ok: false; readonly reason: MigrateFailure }

export type MigrateOptions = {
  readonly current?: number
  readonly migrations?: MigrationTable
}

export function versionOf(raw: unknown): number | null {
  if (typeof raw !== 'object' || raw === null || !('schemaVersion' in raw)) return null
  const version = raw.schemaVersion
  return typeof version === 'number' && Number.isInteger(version) && version >= 1 ? version : null
}

export function migrateSave(raw: unknown, options: MigrateOptions = {}): MigrateResult {
  const current = options.current ?? CURRENT_SCHEMA_VERSION
  const migrations = options.migrations ?? MIGRATIONS
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, reason: 'notObject' }
  }
  const start = versionOf(raw)
  if (start === null) return { ok: false, reason: 'noVersion' }
  if (start > current) return { ok: false, reason: 'newerVersion' }
  if (
    start < 14 &&
    isObject(raw) &&
    Array.isArray(raw.events) &&
    raw.events.some(
      (e) => isObject(e) && e.type === 'spellCast' && e.spell === 'erabiboshi' && e.from === null,
    )
  )
    return { ok: false, reason: 'invalid' }
  if (start < 14 && isObject(raw) && isObject(raw.run) && isObject(raw.run.battle)) {
    const battle = raw.run.battle
    if ('shuffleIndex' in battle || (isObject(battle.current) && 'shuffleBonus' in battle.current))
      return { ok: false, reason: 'invalid' }
    if (start < 13 && ('tailwind' in battle || 'iceHeart' in battle || 'shadowHide' in battle))
      return { ok: false, reason: 'invalid' }
  }
  let value: unknown = raw
  for (let from = start; from < current; from++) {
    const migrate = migrations[from]
    if (migrate === undefined) return { ok: false, reason: 'noMigration' }
    try {
      value = migrate(value)
    } catch {
      return { ok: false, reason: 'invalid' }
    }
    // 1段ごとに、版が1つ上がったことを確かめる（移行の書き忘れを見逃さない）
    if (versionOf(value) !== from + 1) return { ok: false, reason: 'invalid' }
  }
  return { ok: true, raw: value }
}
