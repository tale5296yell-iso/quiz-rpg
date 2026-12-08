// コンテンツ（src/data の JSON）を検証する。prebuild と pnpm check から呼ばれる（design.md 9.2・9.4）。
// 検査の中身は src/data/parseContent.ts（画面の load.ts と同じ）。エラーがあれば終了コード1で終わる。
// 下書き（content/drafts）は検査しない。作りかけの下書きでビルドを止めないため（下書きは export-review が検査する）。
//
// 使い方：pnpm validate:content [検証するフォルダ（省略時は src/data）]

import { join, resolve } from 'node:path'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE, type Balance } from '../src/game/balance.ts'
import { STARS } from '../src/game/types.ts'
import { checkArtFiles } from './lib/art-files.ts'
import { isDirectRun } from './lib/cli.ts'
import { readArtFiles, readRawContent } from './lib/fs-content.ts'

export type ValidationReport = {
  readonly files: number
  readonly errors: readonly string[]
  readonly warnings: readonly string[]
  /** ジャンル × ★ の枠の集計（表示用の行） */
  readonly coverageLines: readonly string[]
  /** 遊べる状態かどうかの案内 */
  readonly readiness: readonly string[]
}

/** 枠の集計を表にする。目標に足りない数を（-n）で示す */
export function formatCoverage(
  coverage: ReturnType<typeof parseContent>['coverage'],
  balance: Balance,
): string[] {
  const target = balance.contentTargets.starCounts
  const header = `ジャンル    ${STARS.map((s) => `★${s}`.padStart(7)).join('')}   不足`
  const lines = coverage.map(({ genre, counts }) => {
    let shortage = 0
    const cells = counts.map((n, i) => {
      const lack = Math.max(0, (target[i] ?? 0) - n)
      shortage += lack
      return (lack > 0 ? `${n}(-${lack})` : `${n}`).padStart(7)
    })
    return `${genre.padEnd(12)}${cells.join('')}   ${shortage}`
  })
  return [`目標: ★1〜★5 = ${target.join('/')}`, header, ...lines]
}

/**
 * 指定したフォルダのコンテンツを検証する。
 * 加工した絵（M8 の D5）は artDir（既定はコンテンツのフォルダの隣の assets/art。src/data なら src/assets/art）を見る
 */
export function validateContentDir(
  dir: string,
  balance: Balance = BALANCE,
  artDir: string = join(dir, '..', 'assets', 'art'),
): ValidationReport {
  const read = readRawContent(dir)
  const result = parseContent(read.raw, { balance })
  const format = (issue: (typeof result.issues)[number]) => `${issue.where}: ${issue.message}`
  // 絵のファイルの検査は、art.json が読めたときだけ（読めなければ parseContent のエラーが出ている）
  const art =
    result.content === null ? null : checkArtFiles(result.content.art, readArtFiles(artDir))
  return {
    files: read.files,
    errors: [
      ...read.errors,
      ...result.issues.filter((issue) => issue.level === 'error').map(format),
      ...(art?.errors ?? []),
    ],
    warnings: [
      ...result.issues.filter((issue) => issue.level === 'warning').map(format),
      ...(art?.warnings ?? []),
    ],
    coverageLines: formatCoverage(result.coverage, balance),
    readiness: result.readiness,
  }
}

function main(): void {
  const dir = resolve(process.argv[2] ?? 'src/data')
  const report = validateContentDir(dir)
  console.log('問題の枠の集計（手作業のジャンル）')
  for (const line of report.coverageLines) console.log(`  ${line}`)
  if (report.readiness.length > 0) {
    console.log('遊ぶ前に そろえるもの')
    for (const line of report.readiness) console.log(`  - ${line}`)
  }
  for (const warning of report.warnings) console.warn(`警告: ${warning}`)
  for (const error of report.errors) console.error(`エラー: ${error}`)
  console.log(
    `コンテンツの検証: ${report.files} ファイル、エラー ${report.errors.length} 件、警告 ${report.warnings.length} 件`,
  )
  if (report.errors.length > 0) {
    process.exitCode = 1
  }
}

if (isDirectRun(import.meta.url)) {
  main()
}
