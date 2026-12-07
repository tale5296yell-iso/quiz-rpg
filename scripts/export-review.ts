// 下書き（content/drafts）を、確認用の TSV（content/review）に書き出す（design.md 9.1 ③）。
// 下書きの検査もここで行う。エラーがあれば何も書かずに終了コード1。
//
// 使い方：pnpm export-review <ジャンル> [--date YYYYMMDD] [--dry-run]
//   --dry-run：下書きを検査して結果を表示するだけで、書き出さない

import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { BALANCE } from '../src/game/balance.ts'
import { isDirectRun, parseArgs } from './lib/cli.ts'
import { readDraftFiles, readLedger, readRawContent } from './lib/fs-content.ts'
import { PATHS } from './lib/paths.ts'
import { planExport } from './lib/pipeline.ts'

export type RunResult = { readonly exitCode: 0 | 1; readonly lines: readonly string[] }

/** 今日の日付（YYYYMMDD、この PC の時刻） */
export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
}

export function runExport(options: {
  readonly root: string
  readonly genre: string
  readonly date: string
  readonly dryRun: boolean
}): RunResult {
  const { root } = options
  const content = readRawContent(join(root, PATHS.data))
  const drafts = readDraftFiles(join(root, PATHS.drafts))
  const ledger = readLedger(join(root, PATHS.ledger))
  const readErrors = [...content.errors, ...drafts.errors, ...(ledger.ok ? [] : [ledger.error])]
  if (readErrors.length > 0 || !ledger.ok) {
    return { exitCode: 1, lines: readErrors.map((e) => `エラー: ${e}`) }
  }
  const reviewDir = join(root, PATHS.review)
  const existingNames = existsSync(reviewDir) ? readdirSync(reviewDir) : []
  const plan = planExport({
    genre: options.genre,
    draftFiles: drafts.files,
    ledger: ledger.value,
    raw: content.raw,
    balance: BALANCE,
    date: options.date,
    existingNames,
  })
  if (!plan.ok) {
    return { exitCode: 1, lines: plan.errors.map((e) => `エラー: ${e}`) }
  }
  if (options.dryRun) {
    return {
      exitCode: 0,
      lines: [...plan.report, `（--dry-run のため書き出していません: ${plan.fileName}）`],
    }
  }
  mkdirSync(reviewDir, { recursive: true })
  // wx：同じ名前のファイルがあれば失敗する（確認中の TSV を上書きしない）
  writeFileSync(join(reviewDir, plan.fileName), plan.tsv, { encoding: 'utf8', flag: 'wx' })
  return {
    exitCode: 0,
    lines: [...plan.report, `書き出しました: ${PATHS.review}/${plan.fileName}`],
  }
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2), {
    valueOptions: ['date'],
    flagOptions: ['dry-run'],
  })
  const genre = parsed.ok ? parsed.args.positional[0] : undefined
  if (!parsed.ok || genre === undefined || parsed.args.positional.length !== 1) {
    if (!parsed.ok) console.error(`エラー: ${parsed.error}`)
    console.error('使い方: pnpm export-review <ジャンル> [--date YYYYMMDD] [--dry-run]')
    process.exitCode = 1
    return
  }
  const result = runExport({
    root: resolve('.'),
    genre,
    date: parsed.args.values.get('date') ?? today(),
    dryRun: parsed.args.flags.has('dry-run'),
  })
  for (const line of result.lines) console.log(line)
  process.exitCode = result.exitCode
}

if (isDirectRun(import.meta.url)) {
  main()
}
