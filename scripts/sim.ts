// バランスのシミュレーション（pnpm sim。design.md 7.3・10章、M2 の 2.8）。
// 本番のモンスター・エリア（src/data）と、sim 専用の合成の問題で、想定プレイヤーごとに森を遊ばせて集計する。
//
// 使い方：pnpm sim [--runs 1000] [--seed 1] [--questions synthetic|production]

import { resolve } from 'node:path'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { isDirectRun, parseArgs } from './lib/cli.ts'
import { readRawContent } from './lib/fs-content.ts'
import { SIM_DEFAULTS } from './lib/sim-config.ts'
import { runSim } from './lib/sim-report.ts'

function positiveInt(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} は1以上の整数にします: ${value}`)
  return n
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2), {
    valueOptions: ['runs', 'seed', 'questions'],
    flagOptions: [],
  })
  if (!parsed.ok) {
    console.error(parsed.error)
    process.exitCode = 1
    return
  }
  const { values } = parsed.args
  const questions = values.get('questions') ?? 'synthetic'
  if (questions !== 'synthetic' && questions !== 'production') {
    console.error(`--questions は synthetic か production にします: ${questions}`)
    process.exitCode = 1
    return
  }
  const read = readRawContent(resolve('src/data'))
  const result = parseContent(read.raw, { balance: BALANCE })
  if (read.errors.length > 0 || result.content === null) {
    console.error(
      'src/data のコンテンツにエラーがあります。pnpm validate:content で確かめてください',
    )
    process.exitCode = 1
    return
  }
  console.log(
    runSim({
      base: result.content,
      balance: BALANCE,
      questions,
      runs: positiveInt(values.get('runs'), SIM_DEFAULTS.runs, 'runs'),
      seed: positiveInt(values.get('seed'), SIM_DEFAULTS.seed, 'seed'),
      maxQuestions: SIM_DEFAULTS.maxQuestions,
    }),
  )
}

if (isDirectRun(import.meta.url)) {
  main()
}
