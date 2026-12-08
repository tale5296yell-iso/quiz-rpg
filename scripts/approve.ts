// 確認済みの TSV を読み、OK と FIX の行に正式な ID を付けて src/data/questions/<genre>.json に取り込む（design.md 9.1 ⑤）。
// ユーザーの指示があったときだけ実行する（CLAUDE.md）。指示の前に状態を確かめるときは --dry-run を使う。
// 検証がすべて通ってから書く。エラーが1件でもあれば、何も書かずに終了コード1。
//
// 使い方：pnpm run approve <TSV のパス> [--dry-run]

import { readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { BALANCE } from '../src/game/balance.ts'
import { isDirectRun, parseArgs } from './lib/cli.ts'
import { readDraftFiles, readLedger, readRawContent, writeFileAtomic } from './lib/fs-content.ts'
import { PATHS } from './lib/paths.ts'
import { planApprove } from './lib/pipeline.ts'

export type RunResult = { readonly exitCode: 0 | 1; readonly lines: readonly string[] }

export function runApprove(options: {
  readonly root: string
  readonly tsvPath: string
  readonly dryRun: boolean
}): RunResult {
  const { root } = options
  let tsvBytes: Uint8Array
  try {
    tsvBytes = readFileSync(options.tsvPath)
  } catch {
    return { exitCode: 1, lines: [`エラー: TSV を読めません: ${options.tsvPath}`] }
  }
  const content = readRawContent(join(root, PATHS.data))
  const drafts = readDraftFiles(join(root, PATHS.drafts))
  const ledger = readLedger(join(root, PATHS.ledger))
  const readErrors = [...content.errors, ...drafts.errors, ...(ledger.ok ? [] : [ledger.error])]
  if (readErrors.length > 0 || !ledger.ok) {
    return { exitCode: 1, lines: readErrors.map((e) => `エラー: ${e}`) }
  }
  const plan = planApprove({
    tsvBytes,
    tsvName: basename(options.tsvPath),
    draftFiles: drafts.files,
    ledger: ledger.value,
    raw: content.raw,
    balance: BALANCE,
  })
  if (!plan.ok) {
    return {
      exitCode: 1,
      lines: [...plan.errors.map((e) => `エラー: ${e}`), '何も書き込んでいません'],
    }
  }
  if (options.dryRun) {
    return { exitCode: 0, lines: [...plan.report, '（--dry-run のため書き込んでいません）'] }
  }
  // 問題 → 台帳の順に、一時ファイルから名前を変えて書く
  for (const write of plan.writes) {
    writeFileAtomic(join(root, write.path), write.text)
  }
  return {
    exitCode: 0,
    lines: [
      ...plan.report,
      plan.writes.length > 0
        ? `書き込みました: ${plan.writes.map((w) => w.path).join('、')}`
        : '書き込むものはありませんでした',
    ],
  }
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2), { valueOptions: [], flagOptions: ['dry-run'] })
  const tsvPath = parsed.ok ? parsed.args.positional[0] : undefined
  if (!parsed.ok || tsvPath === undefined || parsed.args.positional.length !== 1) {
    if (!parsed.ok) console.error(`エラー: ${parsed.error}`)
    console.error('使い方: pnpm run approve <TSV のパス> [--dry-run]')
    process.exitCode = 1
    return
  }
  const result = runApprove({
    root: resolve('.'),
    tsvPath: resolve(tsvPath),
    dryRun: parsed.args.flags.has('dry-run'),
  })
  for (const line of result.lines) console.log(line)
  process.exitCode = result.exitCode
}

if (isDirectRun(import.meta.url)) {
  main()
}
