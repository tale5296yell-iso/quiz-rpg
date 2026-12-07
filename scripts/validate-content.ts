// コンテンツ（src/data/ の JSON）を検証する。prebuild と pnpm check から呼ばれる。
// エラーがあれば終了コード1で終わる。
//
// M0 では骨組みだけ：JSON として読めるかどうかだけを確かめる。
// M1 で parseContent（Zod のスキーマ、ふりがな記法、参照の整合性、文字数など。design.md 9.2）を通すようにする。
//
// 使い方：pnpm validate:content [検証するフォルダ（省略時は src/data）]

import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export type ValidationReport = {
  readonly files: number
  readonly errors: readonly string[]
  readonly warnings: readonly string[]
}

/** フォルダの中の .json ファイルを、サブフォルダも含めて列挙する */
function listJsonFiles(dir: string): string[] {
  const found: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      found.push(...listJsonFiles(path))
    } else if (name.endsWith('.json')) {
      found.push(path)
    }
  }
  return found.sort()
}

/** 指定したフォルダのコンテンツを検証する */
export function validateContentDir(dir: string): ValidationReport {
  let exists = false
  try {
    exists = statSync(dir).isDirectory()
  } catch {
    exists = false
  }
  if (!exists) {
    return { files: 0, errors: [], warnings: [`コンテンツのフォルダがありません: ${dir}`] }
  }

  const files = listJsonFiles(dir)
  const errors: string[] = []
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    if (text.startsWith('﻿')) {
      errors.push(
        `${relative(process.cwd(), file)}: BOM 付きの UTF-8 です。BOM なしの UTF-8 で保存してください`,
      )
      continue
    }
    try {
      JSON.parse(text)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      errors.push(`${relative(process.cwd(), file)}: JSON として読めません（${message}）`)
    }
  }
  return { files: files.length, errors, warnings: [] }
}

function main(): void {
  const dir = resolve(process.argv[2] ?? 'src/data')
  const report = validateContentDir(dir)
  for (const warning of report.warnings) {
    console.warn(`警告: ${warning}`)
  }
  for (const error of report.errors) {
    console.error(`エラー: ${error}`)
  }
  console.log(
    `コンテンツの検証: ${report.files} ファイル、エラー ${report.errors.length} 件、警告 ${report.warnings.length} 件`,
  )
  if (report.errors.length > 0) {
    process.exitCode = 1
  }
}

/**
 * このファイルが直接実行されたかどうか（テストから import したときは false）。
 * ジャンクションやシンボリックリンク経由で開いても一致するよう、両方を実体のパスにそろえて比べる。
 */
function isDirectRun(): boolean {
  const entry = process.argv[1]
  if (entry === undefined) return false
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isDirectRun()) {
  main()
}
