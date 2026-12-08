// 保存データの移行（design.md 8.9、M4 の 2.3）。純粋関数。
// schemaVersion を見て、1段ずつ新しい形に変える。公開（M6）より前は形を自由に変えてよいので、表は空のまま。
// 公開後に形を変えるときは、CURRENT_SCHEMA_VERSION を上げ、MIGRATIONS[旧版] に「旧版 → 旧版+1」の関数を足し、テストを加える。
// 移行の関数は unknown を受け取って unknown を返す（結果は、この後で Zod が検証する）。

/** 今のアプリが書く保存データの版（saveSchema.ts の schemaVersion と同じ） */
export const CURRENT_SCHEMA_VERSION = 1

export type Migration = (raw: unknown) => unknown

/** MIGRATIONS[from]：from 版を from+1 版に変える */
export type MigrationTable = Readonly<Record<number, Migration>>

export const MIGRATIONS: MigrationTable = {}

export type MigrateFailure = 'notObject' | 'noVersion' | 'newerVersion' | 'noMigration' | 'invalid'

export type MigrateResult =
  | { readonly ok: true; readonly raw: unknown }
  | { readonly ok: false; readonly reason: MigrateFailure }

export type MigrateOptions = {
  readonly current?: number
  readonly migrations?: MigrationTable
}

function versionOf(raw: unknown): number | null {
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
