// Dexie の定義（design.md 8.9、M4 の 2.5）。テーブルは1つ（saves。主キーは id、インデックスなし）。
// dexie を import してよいのは src/db だけ（tests/architecture.test.ts が検査する）。

import Dexie, { type DexieOptions, type Table } from 'dexie'
import type { Save } from '../data/saveSchema.ts'

/** 65面の試作だけで使う DB。既存の保存データに接続しない。 */
export const SAVE_DB_NAME = 'route65-trial'

/** Dexie の版（インデックスを変えるときだけ上げる。データの形の変更は schemaVersion と migrateSave で扱う） */
const DB_VERSION = 1

export type SaveDb = {
  readonly dexie: Dexie
  /** 書くときは Save。読んだ値は検証の前なので、unknown として扱う */
  readonly saves: Table<Save, string>
}

export type SaveDbDeps = Pick<DexieOptions, 'indexedDB' | 'IDBKeyRange'>

export function createSaveDb(name: string, deps: SaveDbDeps = {}): SaveDb {
  // 値が undefined のキーを渡すと、Dexie の既定（ブラウザの indexedDB）を上書きしてしまうので、あるものだけ渡す
  const options: DexieOptions = {}
  if (deps.indexedDB !== undefined) options.indexedDB = deps.indexedDB
  if (deps.IDBKeyRange !== undefined) options.IDBKeyRange = deps.IDBKeyRange
  const dexie = new Dexie(name, options)
  dexie.version(DB_VERSION).stores({ saves: 'id' })
  return { dexie, saves: dexie.table<Save, string>('saves') }
}
