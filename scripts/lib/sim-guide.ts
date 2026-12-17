// pnpm sim --guide（M25 の D6）：ステージ一覧の「目安 Lv」の値を出す。
// 難易度ごとの代表の遊び方（のんびり＝中学年、ふつう・ちょうせん＝大人）で、森から続けて本番の問題で遊び、
// ザコのステージは初めて始めるとき、ぬしのいる最後のステージは初めて勝った ぬし戦を始めたときの、
// 顔ぶれの平均 Lv（切り捨て）の中央値を、ステージごとに出す。areas.json に貼れる JSON で書き出す（貼るのは手で）。
// 参考の行：ため の上乗せ（おおにぎわい と みのりの うた を1回使ったときの、正解で全員に足した合計の平均。M25 の D2）。
// 参考の行：なおしや と こうたい（タクミンを連れて遊び直し、こうたい を使う・使わないで比べる。M26 の D5）。
// 参考の行：えらびぼし（弱点が全部 分かった状態で遊び直し、使う・使わないで比べる。押した回数も）と、
// ほしよみ の子入り と ほしあげ 段3 の子（ナマケボシ相当）入り の比べ（M27 の D5）。遊び直すエリアは --replay で選べる。

import type { Save } from '../../src/data/saveSchema.ts'
import type { Content } from '../../src/data/schema.ts'
import type { Balance } from '../../src/game/balance.ts'
import { createGameContext, type GameContext } from '../../src/game/context.ts'
import { averageLevel } from '../../src/game/party.ts'
import { levelFromExp } from '../../src/game/progression.ts'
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
  /** えらびぼし・ほしよみ の参考の行で遊び直すエリア（省略すると、続けて遊んだ いちばん奥のエリア。M27 の D5） */
  readonly replayArea?: SimAreaId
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

/** 遊び直しの集計（M27 の D5）。stars は ★を足す ため の記録（使った回数・足した★） */
type ReplayTally = {
  runs: number
  bossFirstWins: number
  questions: number
  casts: number
  starUses: number
  starBonus: number
}

const emptyReplay = (): ReplayTally => ({
  runs: 0,
  bossFirstWins: 0,
  questions: 0,
  casts: 0,
  starUses: 0,
  starBonus: 0,
})

function addReplay(t: ReplayTally, got: SimResult | null, casts: number): void {
  if (got === null) return
  t.runs += 1
  t.bossFirstWins += got.bossFirstTryWin ? 1 : 0
  t.questions += got.questions
  t.casts += casts
  t.starUses += got.boosts.starUp.uses
  t.starBonus += got.boosts.starUp.bonus
}

/**
 * 遊び直しの土台（M27 の D5）：通しを終えた save で areaId を遊び直す。lead を渡すと、その子を exp で仲間にして先頭に入れ、
 * 残りは経験値の多い子（その エリアの ぬしは外す。ぬし戦でも3匹のまま）。
 * knowAll なら、そのエリアの敵の弱点を全部 図鑑で分かった状態にする。
 * えらびぼし を まだ覚えていない（ぬしの数が足りない）ときは、足りない分の印を clearedAreaIds に足して覚えた形にする
 */
function replay(
  ctx: GameContext,
  difficulty: Difficulty,
  save: Save,
  areaId: SimAreaId,
  options: {
    readonly lead?: { readonly id: string; readonly exp: number }
    readonly knowAll?: boolean
    readonly erabiboshi?: 'smart' | 'none'
  },
  seed: number,
  maxQuestions: number,
): SimResult | null {
  const area = ctx.index.areaById.get(areaId)
  if (area === undefined || !save.progress.clearedAreaIds.includes(areaId)) return null
  const lead = options.lead
  const companions = [
    ...save.progress.companions.filter((c) => c.id !== lead?.id),
    ...(lead === undefined ? [] : [{ id: lead.id, exp: lead.exp, visits: 1 }]),
  ]
  const ranked = topParty({
    ...save,
    progress: {
      ...save.progress,
      companions: companions.filter((c) => c.id !== lead?.id && c.id !== area.bossId),
    },
  })
  const party = (lead === undefined ? ranked : [lead.id, ...ranked]).slice(0, PARTY_SIZE_MAX)
  const need = ctx.balance.spells.erabiboshi.learnAfterClears
  const cleared = save.progress.clearedAreaIds
  const learnMarks = Array.from(
    { length: Math.max(0, need - cleared.length) },
    (_v, i) => `sim-learn-${i}`,
  )
  const areaMonsters = [
    ...new Set([...area.stages.flatMap((st) => st.monsterIds), area.bossId]),
  ].filter((id): id is string => id !== undefined)
  const bestiary =
    options.knowAll === true
      ? {
          ...save.bestiary,
          ...Object.fromEntries(
            areaMonsters.map((id) => [
              id,
              {
                ...(save.bestiary[id] ?? { defeated: 0, favoriteKnown: false }),
                status: 'weaknessKnown' as const,
              },
            ]),
          ),
        }
      : save.bestiary
  const player = GUIDE_PLAYERS[difficulty]
  return simulateArea({
    ctx,
    policy: {
      ...policyOf(player),
      knowledge: knowledgeOf(player),
      erabiboshi: options.erabiboshi ?? 'none',
    },
    seed,
    areaId,
    maxQuestions,
    save: {
      ...save,
      bestiary,
      progress: {
        ...save.progress,
        companions,
        party,
        clearedAreaIds: [...cleared, ...learnMarks],
      },
    },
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
  // M27 の D5：えらびぼし（弱点が全部 分かった状態で、使わない・使う）と、★を足す ため の子（ほしよみ・ほしあげ 段3）
  const replayArea = options.replayArea ?? chain[chain.length - 1]
  const ERABI_KEYS = ['none', 'smart'] as const
  const STAR_KEYS = ['starRead', 'starReadEvolved', 'starUpTier3'] as const
  type StarKey = (typeof STAR_KEYS)[number]
  const erabi: Record<Difficulty, Record<'none' | 'smart', ReplayTally>> = {
    relaxed: { none: emptyReplay(), smart: emptyReplay() },
    normal: { none: emptyReplay(), smart: emptyReplay() },
    challenge: { none: emptyReplay(), smart: emptyReplay() },
  }
  const starRows = (): Record<StarKey, ReplayTally> => ({
    starRead: emptyReplay(),
    starReadEvolved: emptyReplay(),
    starUpTier3: emptyReplay(),
  })
  const starTally: Record<Difficulty, Record<StarKey, ReplayTally>> = {
    relaxed: starRows(),
    normal: starRows(),
    challenge: starRows(),
  }
  // ほしよみ の子：どこかのエリアの ぬしで、技が ほしよみ。ほしあげ 段3：ランク2 の ほしあげ の子（進化させて段3。ナマケボシ相当）
  const starReader = ctx.content.monsters.find(
    (m) => m.skill === 'starRead' && ctx.content.areas.some((a) => a.bossId === m.id),
  )?.id
  const starUpper = ctx.content.monsters.find(
    (m) => m.skill === 'starUp' && (ctx.index.rankById.get(m.id) ?? 1) >= 2,
  )?.id
  const evolveExp = ctx.balance.expTable[ctx.balance.party.evolveLevel - 1] ?? 0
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
      if (replayArea !== undefined) {
        const replaySeed = seedOf(options.seed, i, chain.length + 1)
        for (const key of ERABI_KEYS) {
          const got = replay(
            ctx,
            difficulty,
            run.finalSave,
            replayArea,
            { knowAll: true, erabiboshi: key },
            replaySeed,
            options.maxQuestions,
          )
          addReplay(erabi[difficulty][key], got, got?.spellsCast.erabiboshi ?? 0)
        }
        const maxExp = Math.max(0, ...run.finalSave.progress.companions.map((c) => c.exp))
        const leads: Record<StarKey, { id: string; exp: number } | undefined> = {
          starRead:
            starReader === undefined
              ? undefined
              : { id: starReader, exp: Math.min(maxExp, Math.max(0, evolveExp - 1)) },
          starReadEvolved:
            starReader === undefined
              ? undefined
              : { id: starReader, exp: Math.max(maxExp, evolveExp) },
          starUpTier3:
            starUpper === undefined
              ? undefined
              : { id: starUpper, exp: Math.max(maxExp, evolveExp) },
        }
        for (const key of STAR_KEYS) {
          const lead = leads[key]
          if (lead === undefined) continue
          const got = replay(
            ctx,
            difficulty,
            run.finalSave,
            replayArea,
            { lead },
            replaySeed,
            options.maxQuestions,
          )
          addReplay(starTally[difficulty][key], got, 0)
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
  const replayName = replayArea === undefined ? '-' : SIM_AREA_LABELS[replayArea]
  const rate = (r: ReplayTally) =>
    `ボス初挑戦 ${Math.round((r.bossFirstWins / r.runs) * 100)}%・${(r.questions / r.runs).toFixed(1)}問`
  lines.push(
    '',
    `■ 参考：えらびぼし（${replayName}を遊び直す。敵の弱点は全部 図鑑で分かった状態。経験値の多い3匹。ボットは弱点、無ければ つれている子の得意を呼ぶ。えらびぼし を覚える前のエリアでは、覚えた形にして回す）`,
  )
  for (const d of DIFFICULTIES) {
    const cell = (r: ReplayTally, name: string, casts: boolean) =>
      r.runs === 0
        ? `${name} -`
        : `${name} ${rate(r)}${casts ? `・押した ${(r.casts / r.runs).toFixed(1)}回` : ''}`
    lines.push(
      `  ${DIFFICULTY_LABELS[d]}：${cell(erabi[d].none, 'えらびぼし なし', false)} ／ ${cell(erabi[d].smart, 'あり', true)}`,
    )
  }
  lines.push(
    '',
    `■ 参考：★を足す ため（${replayName}を遊び直す。その子＋経験値の多い2匹。★の足し＝正解で足した★の合計〔★5 で止まった分は除く〕。6問あたり＝答えた問題6つあたり）`,
    `  ほしよみ の子：${starReader ?? '-（まだいない）'}${starReader !== undefined && replayArea !== undefined && ctx.index.areaById.get(replayArea)?.bossId === starReader ? '（このエリアの ぬしなので、ぬし戦では抜ける）' : ''}／ほしあげ 段3 の子（ナマケボシ相当）：${starUpper ?? '-（ランク2 の ほしあげ の子が いない）'}${starReader === undefined ? '' : `（進化前の行は Lv${levelFromExp(Math.max(0, evolveExp - 1), ctx.balance)} まで）`}`,
  )
  for (const d of DIFFICULTIES) {
    const cell = (r: ReplayTally, name: string) =>
      r.runs === 0
        ? `${name} -`
        : `${name} ${rate(r)}・★の足し 1回 ${r.starUses === 0 ? '-' : signed1(r.starBonus / r.starUses)}・6問あたり ${signed1((r.starBonus / r.questions) * 6)}`
    lines.push(
      `  ${DIFFICULTY_LABELS[d]}：${cell(starTally[d].starRead, 'ほしよみ')} ／ ${cell(starTally[d].starReadEvolved, '進化')} ／ ${cell(starTally[d].starUpTier3, 'ほしあげ 段3')}`,
    )
  }
  return `${lines.join('\n')}\n`
}
