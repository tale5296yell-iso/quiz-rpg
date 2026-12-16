// バランスのシミュレーション（pnpm sim。design.md 7.3・10章、M2 の 2.8）。
// 本番のモンスター・エリア（src/data）と、sim 専用の合成の問題で、想定プレイヤーごとに森を遊ばせて集計する。
//
// 使い方：pnpm sim [--runs 1000] [--seed 1] [--questions synthetic|production]
//   [--set spells.iyashi.cooldown=6,enemyScale.challenge.hp=1.4]（BALANCE の一部を差し替える。パスは scripts/lib/sim-set.ts）
//   [--only <文字列>]（シナリオの名前・条件にこの文字列を含むものだけ回す）
//   [--area forest|cave|ruins|fruit|snow|all]（集計するエリア。既定は森だけ。エリア2〜5 は森から続けて遊ぶ。M15 の D9）

import { resolve } from 'node:path'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { isDirectRun, parseArgs } from './lib/cli.ts'
import { readRawContent } from './lib/fs-content.ts'
import { SIM_AREA_IDS, SIM_DEFAULTS, type SimAreaId } from './lib/sim-config.ts'
import { runSim } from './lib/sim-report.ts'
import { applySets } from './lib/sim-set.ts'

function positiveInt(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} は1以上の整数にします: ${value}`)
  return n
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2), {
    valueOptions: ['runs', 'seed', 'questions', 'set', 'only', 'area'],
    flagOptions: [],
    repeatable: ['set'],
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
  const areaArg = values.get('area') ?? 'forest'
  const areaIds: readonly string[] = SIM_AREA_IDS
  const isArea = (a: string): a is SimAreaId => areaIds.includes(a)
  const areas: SimAreaId[] | null =
    areaArg === 'all' ? [...SIM_AREA_IDS] : isArea(areaArg) ? [areaArg] : null
  if (areas === null) {
    console.error(`--area は ${SIM_AREA_IDS.join('・')}・all のどれかにします: ${areaArg}`)
    process.exitCode = 1
    return
  }
  const set = applySets(BALANCE, values.get('set') ?? '')
  if (!set.ok) {
    console.error(set.error)
    process.exitCode = 1
    return
  }
  if (set.applied.length > 0) console.log(`--set：${set.applied.join('、')}`)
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
      balance: set.balance,
      questions,
      runs: positiveInt(values.get('runs'), SIM_DEFAULTS.runs, 'runs'),
      seed: positiveInt(values.get('seed'), SIM_DEFAULTS.seed, 'seed'),
      maxQuestions: SIM_DEFAULTS.maxQuestions,
      areas,
      ...(values.get('only') === undefined ? {} : { only: values.get('only') }),
    }),
  )
}

if (isDirectRun(import.meta.url)) {
  main()
}
