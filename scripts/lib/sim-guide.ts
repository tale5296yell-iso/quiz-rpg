// pnpm sim --guide（M25 の D6）：ステージ一覧の「目安 Lv」の値を出す。
// 難易度ごとの代表の遊び方（のんびり＝中学年、ふつう・ちょうせん＝大人）で、森から続けて本番の問題で遊び、
// ザコのステージは初めて始めるとき、ぬしのいる最後のステージは初めて勝った ぬし戦を始めたときの、
// 顔ぶれの平均 Lv（切り捨て）の中央値を、ステージごとに出す。areas.json に貼れる JSON で書き出す（貼るのは手で）。
// 参考の行：ため の上乗せ（おおにぎわい と みのりの うた を1回使ったときの、正解で全員に足した合計の平均。M25 の D2）。
// 参考の行：なおしや と こうたい（タクミンを連れて遊び直し、こうたい を使う・使わないで比べる。M26 の D5）。

import type { Save } from '../../src/data/saveSchema.ts'
import type { Content } from '../../src/data/schema.ts'
import type { Balance } from '../../src/game/balance.ts'
import { createGameContext, type GameContext } from '../../src/game/context.ts'
import { averageLevel } from '../../src/game/party.ts'
import { newSave } from '../../src/game/save.ts'
import {
  type BoostRecord,
  type SimResult,
  simulateArea,
  topParty,
} from '../../src/game/simulate.ts'
import { stageNumber } from '../../src/game/stages.ts'
import { DIFFICULTIES, type Difficulty, PARTY_SIZE_MAX } from '../../src/game/types.ts'
import {
  DIFFICULTY_LABELS,
  knowledgeOf,
  PLAYERS,
  type PlayerId,
  policyOf,
  SIM_AREA_IDS,
  SIM_AREA_LABELS,
  type SimAreaId,
} from './sim-config.ts'
import { withAddedCompanions } from './sim-report.ts'

/** 難易度ごとの代表のプレイヤー（M25 の D6） */
export const GUIDE_PLAYERS: Readonly<Record<Difficulty, PlayerId>> = {
  relaxed: 'mid',
  normal: 'adult',
  challenge: 'adult',
}

/** --runs を書かないときの回数（森から お祭りの町まで続けて遊ぶので重い。値を仮決めする数） */
export const GUIDE_DEFAULT_RUNS = 30

/** 続けて遊ぶエリアごとに、シードをずらす値（sim-report の AREA_SEED_STEP と同じ考え方） */
const GUIDE_AREA_SEED_STEP = 7919

export type GuideOptions = {
  readonly base: Content
  readonly balance: Balance
  readonly runs: number
  readonly seed: number
  readonly maxQuestions: number
  /** 森から、このうち いちばん奥のエリアまで続けて遊ぶ */
  readonly areas: readonly SimAreaId[]
}

/** 1回の通しの、エリアごと・ステージごとの顔ぶれの平均 Lv（届かなかったステージは undefined） */
export type GuideRun = ReadonlyMap<SimAreaId, readonly (number | undefined)[]>

/** 中央値（数が偶数なら下の真ん中。Lv は整数のまま）。空なら null */
export function lowerMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null
}

/**
 * 地図の順に並べた値を、手前より下がらないようにそろえる（parseContent の「奥ほど下がらない」に合わせる）。
 * null は飛ばす。そろえた所は raised に true
 */
export function nonDecreasing(values: readonly (number | null)[]): {
  readonly values: (number | null)[]
  readonly raised: boolean[]
} {
  let max: number | null = null
  const raised: boolean[] = []
  const out = values.map((v) => {
    if (v === null) {
      raised.push(false)
      return null
    }
    const lifted = max !== null && v < max
    raised.push(lifted)
    max = lifted ? max : v
    return max
  })
  return { values: out, raised }
}

/** 1回目 i・エリアの順 k のシード */
function seedOf(seed: number, i: number, k: number): number {
  return (Math.imul(seed, 1_000_003) + i + k * GUIDE_AREA_SEED_STEP) >>> 0
}

/** 代表の遊び方で森から続けて1回遊び、ステージごとの顔ぶれの平均 Lv を記録する。最後の save も返す */
export function guideRun(
  ctx: GameContext,
  difficulty: Difficulty,
  chain: readonly SimAreaId[],
  seed: number,
  maxQuestions: number,
): { readonly levels: GuideRun; readonly finalSave: Save | null } {
  const player = GUIDE_PLAYERS[difficulty]
  const policy = { ...policyOf(player), knowledge: knowledgeOf(player) }
  let save = newSave({ id: 'sim', now: 0, name: 'sim', difficulty, display: 'kanji' })
  const levels = new Map<SimAreaId, (number | undefined)[]>()
  for (const [k, areaId] of chain.entries()) {
    const area = ctx.index.areaById.get(areaId)
    if (area === undefined) break
    const last = area.stages.length - 1
    const row: (number | undefined)[] = Array.from({ length: area.stages.length }, () => undefined)
    levels.set(areaId, row)
    let bossStart: number | null = null
    const result = simulateArea({
      ctx,
      policy,
      seed: (seed + k * GUIDE_AREA_SEED_STEP) >>> 0,
      areaId,
      maxQuestions,
      save: withAddedCompanions(save, ctx, chain, areaId),
      onStep: (s) => {
        const run = s.run
        if (run === null || run.areaId !== areaId) return s
        const stage = stageNumber(run)
        if (stage === null) return s
        const level = averageLevel(
          s,
          run.members.map((m) => m.id),
          ctx.balance,
        )
        if (level === null) return s
        // ザコのステージ：初めて始めたとき
        if (stage < last && row[stage] === undefined) row[stage] = level
        // ぬしのステージ：初めて勝った ぬし戦を、始めたときの値
        if (s.events.some((e) => e.type === 'battleStart' && e.isBoss)) bossStart = level
        if (run.battle?.isBoss === true && run.battle.phase === 'won' && row[last] === undefined) {
          row[last] = bossStart ?? level
        }
        return s
      },
    })
    if (!result.cleared) return { levels, finalSave: null }
    save = result.finalSave
  }
  return { levels, finalSave: save }
}

/**
 * ため の上乗せの参考（M25 の D2）：通しを終えた save に、その技を持つ ぬし（チェーンの中のエリアの ぬし）を
 * いちばん多い経験値で仲間にし、ぬし＋経験値の多い2匹で、最後のエリアを遊び直す
 */
function boostReplay(
  ctx: GameContext,
  difficulty: Difficulty,
  chain: readonly SimAreaId[],
  save: Save,
  skill: 'oonigiwai' | 'harvest',
  seed: number,
  maxQuestions: number,
): BoostRecord | null {
  const bossId = chain
    .map((id) => ctx.index.areaById.get(id)?.bossId)
    .find((id) => id !== undefined && ctx.index.monsterById.get(id)?.skill === skill)
  const areaId = chain[chain.length - 1]
  if (bossId === undefined || areaId === undefined) return null
  const exp = Math.max(0, ...save.progress.companions.map((c) => c.exp))
  const companions = [
    ...save.progress.companions.filter((c) => c.id !== bossId),
    { id: bossId, exp, visits: 1 },
  ]
  const others = topParty({ ...save, progress: { ...save.progress, companions } }).filter(
    (id) => id !== bossId,
  )
  const party = [bossId, ...others].slice(0, PARTY_SIZE_MAX)
  const player = GUIDE_PLAYERS[difficulty]
  const result = simulateArea({
    ctx,
    policy: { ...policyOf(player), knowledge: knowledgeOf(player) },
    seed,
    areaId,
    maxQuestions,
    save: { ...save, progress: { ...save.progress, companions, party } },
    party,
  })
  return result.boosts[skill]
}

/** なおしや・こうたい の参考で遊び直すエリア（タクミンが ぬし戦で抜けない所。ぬしのステージでも3匹そろう。M26 の実装レビュー） */
const SWAP_REPLAY_AREA: SimAreaId = 'festival'

/**
 * なおしや・こうたい の参考（M26 の D5）：通しを終えた save（こうたい を覚えている）で、お祭りの町を遊び直す。
 * タクミン（なおしや の ぬし）を いちばん多い経験値で仲間にし、withTakumin なら タクミン＋経験値の多い2匹、
 * そうでなければ 経験値の多い3匹（どちらも、お祭りの町の ぬしは外す。ぬし戦でも3匹のまま）
 */
function swapReplay(
  ctx: GameContext,
  difficulty: Difficulty,
  save: Save,
  withTakumin: boolean,
  koutai: 'none' | 'fainted',
  seed: number,
  maxQuestions: number,
): SimResult | null {
  // 通しが お祭りの町まで届いていない・こうたい をまだ覚えていない（からくり工場まで遊んでいない）なら出さない
  if (!save.progress.clearedAreaIds.includes(SWAP_REPLAY_AREA)) return null
  if (save.progress.clearedAreaIds.length < ctx.balance.spells.koutai.learnAfterClears) return null
  const area = ctx.index.areaById.get(SWAP_REPLAY_AREA)
  const takumin = ctx.content.monsters.find(
    (m) => m.skill === 'resetSpells' && ctx.content.areas.some((a) => a.bossId === m.id),
  )?.id
  if (area === undefined || takumin === undefined) return null
  const exp = Math.max(0, ...save.progress.companions.map((c) => c.exp))
  const companions = [
    ...save.progress.companions.filter((c) => c.id !== takumin),
    { id: takumin, exp, visits: 1 },
  ]
  const ranked = topParty({
    ...save,
    progress: {
      ...save.progress,
      companions: companions.filter((c) => c.id !== takumin && c.id !== area.bossId),
    },
  })
  const party = (withTakumin ? [takumin, ...ranked] : ranked).slice(0, PARTY_SIZE_MAX)
  const player = GUIDE_PLAYERS[difficulty]
  return simulateArea({
    ctx,
    policy: { ...policyOf(player), knowledge: knowledgeOf(player), koutai },
    seed,
    areaId: SWAP_REPLAY_AREA,
    maxQuestions,
    save: { ...save, progress: { ...save.progress, companions, party } },
    party,
  })
}

/** なおしや・こうたい の参考の集計（M26 の D5） */
type SwapTally = { runs: number; bossFirstWins: number; questions: number; koutai: number }

const emptySwap = (): SwapTally => ({ runs: 0, bossFirstWins: 0, questions: 0, koutai: 0 })

const signed1 = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`

/** pnpm sim --guide の出力の全文 */
export function runGuide(options: GuideOptions): string {
  const ctx = createGameContext(options.base, options.balance)
  const lastIndex = Math.max(...options.areas.map((a) => SIM_AREA_IDS.indexOf(a)))
  const chain = SIM_AREA_IDS.slice(0, lastIndex + 1).filter((id) => ctx.index.areaById.has(id))
  // エリア → ステージ → 難易度 → 1回ごとの値
  const samples = new Map<SimAreaId, Record<Difficulty, number[]>[]>()
  const boosts: Record<Difficulty, Record<'oonigiwai' | 'harvest', BoostRecord>> = {
    relaxed: { oonigiwai: { uses: 0, bonus: 0 }, harvest: { uses: 0, bonus: 0 } },
    normal: { oonigiwai: { uses: 0, bonus: 0 }, harvest: { uses: 0, bonus: 0 } },
    challenge: { oonigiwai: { uses: 0, bonus: 0 }, harvest: { uses: 0, bonus: 0 } },
  }
  // こうたい を使わない・使う（気絶が出たら）× タクミン（なおしや）あり・なし
  const SWAP_KEYS = ['none-off', 'fainted-off', 'none-on', 'fainted-on'] as const
  type SwapKey = (typeof SWAP_KEYS)[number]
  const emptyRow = (): Record<SwapKey, SwapTally> => ({
    'none-off': emptySwap(),
    'fainted-off': emptySwap(),
    'none-on': emptySwap(),
    'fainted-on': emptySwap(),
  })
  const swaps: Record<Difficulty, Record<SwapKey, SwapTally>> = {
    relaxed: emptyRow(),
    normal: emptyRow(),
    challenge: emptyRow(),
  }
  for (const id of chain) {
    const stages = ctx.index.areaById.get(id)?.stages.length ?? 0
    samples.set(
      id,
      Array.from({ length: stages }, () => ({ relaxed: [], normal: [], challenge: [] })),
    )
  }
  for (const difficulty of DIFFICULTIES) {
    for (let i = 0; i < options.runs; i++) {
      const seed = seedOf(options.seed, i, 0)
      const run = guideRun(ctx, difficulty, chain, seed, options.maxQuestions)
      for (const [areaId, row] of run.levels) {
        row.forEach((level, s) => {
          if (level !== undefined) samples.get(areaId)?.[s]?.[difficulty].push(level)
        })
      }
      if (run.finalSave === null) continue
      for (const skill of ['oonigiwai', 'harvest'] as const) {
        const got = boostReplay(
          ctx,
          difficulty,
          chain,
          run.finalSave,
          skill,
          seedOf(options.seed, i, chain.length),
          options.maxQuestions,
        )
        if (got === null) continue
        boosts[difficulty][skill] = {
          uses: boosts[difficulty][skill].uses + got.uses,
          bonus: boosts[difficulty][skill].bonus + got.bonus,
        }
      }
      for (const key of SWAP_KEYS) {
        const [koutai, takumin] = key.split('-')
        const got = swapReplay(
          ctx,
          difficulty,
          run.finalSave,
          takumin === 'on',
          koutai === 'fainted' ? 'fainted' : 'none',
          seedOf(options.seed, i, chain.length),
          options.maxQuestions,
        )
        if (got === null) continue
        const t = swaps[difficulty][key]
        t.runs += 1
        t.bossFirstWins += got.bossFirstTryWin ? 1 : 0
        t.questions += got.questions
        t.koutai += got.spellsCast.koutai
      }
    }
  }

  // 中央値を地図の順に並べ、難易度ごとに「奥ほど下がらない」にそろえる
  const flat = chain.flatMap((areaId) =>
    (samples.get(areaId) ?? []).map((byDifficulty, stage) => ({ areaId, stage, byDifficulty })),
  )
  const smooth = (d: Difficulty) => nonDecreasing(flat.map((f) => lowerMedian(f.byDifficulty[d])))
  const smoothed: Record<Difficulty, ReturnType<typeof nonDecreasing>> = {
    relaxed: smooth('relaxed'),
    normal: smooth('normal'),
    challenge: smooth('challenge'),
  }

  const lines: string[] = []
  const last = chain[chain.length - 1]
  lines.push(
    `pnpm sim --guide（シード ${options.seed}、各難易度 ${options.runs} 回、本番の問題、森から ${last === undefined ? '-' : SIM_AREA_LABELS[last]} まで続けて遊ぶ、打ち切り ${options.maxQuestions} 問）`,
    `代表の遊び方：${DIFFICULTIES.map((d) => `${DIFFICULTY_LABELS[d]}＝${PLAYERS[GUIDE_PLAYERS[d]].label}`).join('、')}（顔ぶれは判定の行と同じ、エリアの頭で足す）`,
    'ザコのステージは初めて始めるとき、ぬしのステージは初めて勝った ぬし戦を始めたときの、顔ぶれの平均 Lv（切り捨て）の中央値',
    '奥ほど下がらないよう、手前より小さい値は手前の値にそろえた（* の所）。( ) は届いた回数',
  )
  let k = 0
  const json: Record<string, ({ [d in Difficulty]: number | null } | null)[]> = {}
  for (const areaId of chain) {
    const rows = samples.get(areaId) ?? []
    const area = ctx.index.areaById.get(areaId)
    lines.push('', `【${SIM_AREA_LABELS[areaId]}】`)
    json[areaId] = rows.map((byDifficulty, stage) => {
      const index = k
      k += 1
      const cells = DIFFICULTIES.map((d) => {
        const v = smoothed[d].values[index] ?? null
        const mark = smoothed[d].raised[index] === true ? '*' : ''
        return `${DIFFICULTY_LABELS[d]} ${v === null ? '-' : `${v}${mark}`}(${byDifficulty[d].length})`
      })
      const name =
        area !== undefined && stage === area.stages.length - 1
          ? 'ボスの ステージ'
          : `ステージ${stage + 1}`
      lines.push(`  ${name.padEnd(10)} ${cells.join('  ')}`)
      return {
        relaxed: smoothed.relaxed.values[index] ?? null,
        normal: smoothed.normal.values[index] ?? null,
        challenge: smoothed.challenge.values[index] ?? null,
      }
    })
  }
  lines.push(
    '',
    '■ areas.json に貼る値（ステージの順に "guide"。null は届かなかった所。貼るのは手で）',
    JSON.stringify(json, null, 2),
  )

  lines.push(
    '',
    `■ 参考：ため の上乗せ（1回使ったときの、正解で全員に足した合計の平均。${last === undefined ? '-' : SIM_AREA_LABELS[last]}を遊び直す。ぬし＋経験値の多い2匹）`,
  )
  for (const d of DIFFICULTIES) {
    const cell = (r: BoostRecord, name: string) =>
      r.uses === 0 ? `${name} -（0回）` : `${name} ${signed1(r.bonus / r.uses)}（${r.uses}回）`
    lines.push(
      `  ${DIFFICULTY_LABELS[d]}（${PLAYERS[GUIDE_PLAYERS[d]].label}）：${cell(boosts[d].oonigiwai, 'おおにぎわい')} ／ ${cell(boosts[d].harvest, 'みのりの うた')}`,
    )
  }
  lines.push(
    '',
    `■ 参考：なおしや と こうたい（${SIM_AREA_LABELS[SWAP_REPLAY_AREA]}を遊び直す。タクミン あり＝タクミン＋経験値の多い2匹、なし＝経験値の多い3匹。こうたい は1ステージ1回、気絶した子が出たら使う）`,
  )
  for (const d of DIFFICULTIES) {
    const cell = (r: SwapTally, name: string) =>
      r.runs === 0
        ? `${name} -`
        : `${name} ボス初挑戦 ${Math.round((r.bossFirstWins / r.runs) * 100)}%・${(r.questions / r.runs).toFixed(1)}問・こうたい ${(r.koutai / r.runs).toFixed(1)}回`
    lines.push(
      `  ${DIFFICULTY_LABELS[d]} タクミン なし：${cell(swaps[d]['none-off'], 'こうたい なし')} ／ ${cell(swaps[d]['fainted-off'], 'あり')}`,
      `  ${DIFFICULTY_LABELS[d]} タクミン あり：${cell(swaps[d]['none-on'], 'こうたい なし')} ／ ${cell(swaps[d]['fainted-on'], 'あり')}`,
    )
  }
  return `${lines.join('\n')}\n`
}
