// pnpm sim の本体：シナリオを回し、集計し、合格の目安を判定して、表の文字列を返す（M2 の 2.8）。
// 時刻などを出力に入れず、同じ引数なら同じ出力にする。

import type { Save } from '../../src/data/saveSchema.ts'
import type { Content, Mission } from '../../src/data/schema.ts'
import type { Balance } from '../../src/game/balance.ts'
import { createGameContext, type GameContext } from '../../src/game/context.ts'
import { levelFromExp } from '../../src/game/progression.ts'
import { nextInt, seedRng } from '../../src/game/random.ts'
import { step } from '../../src/game/run.ts'
import { newSave } from '../../src/game/save.ts'
import { type SimResult, simulateArea, topParty } from '../../src/game/simulate.ts'
import { whistleBlock } from '../../src/game/whistle.ts'
import { withoutCharge } from './sim-areas.ts'
import { type ArrivalCache, prefixContentKey } from './sim-cache.ts'
import {
  ADDED_SKILL_ORDER,
  BEST_EXP_RUNS,
  BEST_GROUPS,
  DIFFICULTY_LABELS,
  GENRE_SET_LABELS,
  type GenreSet,
  JUDGED_SETS,
  KOUTAI_RESERVE_SIZE,
  knowledgeOf,
  PARTY_SIZE_BY_AREA,
  PLAYERS,
  REF,
  type Scenario,
  SIM_AREA_IDS,
  SIM_AREA_LABELS,
  type SimAreaId,
  scenarios,
  TARGETS,
  type Target,
} from './sim-config.ts'
import { syntheticContent } from './sim-content.ts'

export type SimOptions = {
  /** 本番のコンテンツ（モンスター・エリア。questions が production なら問題も） */
  readonly base: Content
  readonly balance: Balance
  readonly questions: 'synthetic' | 'production'
  readonly runs: number
  readonly seed: number
  readonly maxQuestions: number
  /** シナリオを絞る（名前・条件にこの文字列を含むものだけ。省略すると全部） */
  readonly only?: string
  /**
   * 集計するエリア（M15 の D9。省略すると森だけ）。エリア2・3 は、森をはじめてクリアした save のまま続けて遊ぶ
   * （エリア2 だけを指定しても、森から遊んで、エリア2 だけを集計する）
   */
  readonly areas?: readonly SimAreaId[]
  /**
   * 集計する最初のエリアに着いたときの save の とっておき（sim-cache.ts）。あれば、着くまでのエリアを遊ばずに そこから遊ぶ。
   * 省略すると、毎回 森から遊ぶ
   */
  readonly arrivals?: ArrivalCache
}

export type ScenarioStats = {
  readonly runs: number
  readonly firstTryClear: number
  /** ボスへの初挑戦で勝った割合（M13 の D6） */
  readonly bossFirstTryWin: number
  /** ステージ1を はじめての挑戦で（負けずに）クリアした割合 */
  readonly stage1FirstTry: number
  readonly cleared: number
  readonly bossLossMean: number
  /** ボスへの敗北数の分布（0, 1, 2, 3, 4回以上）の割合 */
  readonly bossLossDist: readonly [number, number, number, number, number]
  readonly bossLoss3Plus: number
  /** ザコへの敗北数の平均（チュートリアル戦を除く。入口に戻される、いちばんやめたくなる負け方） */
  readonly zakoLossMean: number
  /** ザコに1回以上負けた割合（チュートリアル戦を除く） */
  readonly zakoLoss1Plus: number
  /** 初クリアがノーダメージだった割合（大人の緊張感の目安） */
  readonly noDamageClear: number
  readonly questionsMean: number
  readonly questionsP90: number
  /** ボスに着いたときの Lv の平均 */
  readonly firstBossLevelMean: number
  readonly clearLevelMean: number
  /** レベル → ボス戦の勝ち数と戦った数 */
  readonly bossWinByLevel: ReadonlyMap<number, { readonly won: number; readonly total: number }>
  readonly spellsMean: {
    readonly iyashi: number
    readonly miyaburu: number
    readonly futatsukeshi: number
    readonly yobinaoshi: number
    readonly mamorinotate: number
  }
  /** たてで防いだ回数の平均 */
  readonly shieldBlocksMean: number
  /** 初クリアまで（クリアしなければ止めた所まで）に、そのエリアのレアに出会った割合（M16 の D6。レアのないエリアは 0） */
  readonly rareMetRate: number
  /** ザコ1戦の問題数の平均（チュートリアル戦を除く。テンポ。M15 の D9） */
  readonly zakoBattleQuestionsMean: number
  /** 1ステージの問題数の平均（初クリアまで。負けてやり直した分を含む）と、いちばん多いステージの平均 */
  readonly stageQuestionsMean: number
  readonly stageQuestionsMax: number
  /** ステージごと・ミッションごとの、初めてのクリアで王冠を取った割合（クリアした回のうち） */
  readonly missionRates: readonly (readonly number[])[]
  /** 仲間の スキルを使った回数の平均 */
  readonly skillsMean: number
  /** ため（2ばい・ほしあげ）を外して失った割合 */
  readonly preparedLostRate: number
  /** 選んだ候補が★1 だった割合（★が見えるときだけ） */
  readonly star1Rate: number
  /** 勝ったボス戦の問題数の平均と、2問以内で倒した割合 */
  readonly bossWinQuestionsMean: number
  readonly bossQuick: number
  readonly tutorialWeaknessHit: number
  readonly tutorialLossMean: number
  readonly drawnStarsMean: number
  readonly shownStarsMean: number
  readonly starMismatch: number
  readonly weaknessOffered: number
  readonly capped: number
  /** best の顔ぶれで選んだ組の名前（first では なし） */
  readonly partyLabel?: string
}

const mean = (values: readonly number[]) =>
  values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length
const rate = (values: readonly boolean[]) => mean(values.map((v) => (v ? 1 : 0)))

/** 90パーセンタイル（小さい方から90%の位置の値） */
export function percentile90(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.9) - 1] ?? 0
}

/** チュートリアル戦を除いた、ザコへの敗北数（SimResult.zakoLosses はチュートリアル戦の負けを含む） */
const zakoLossesOf = (r: SimResult) => r.zakoLosses - r.tutorial.losses

export function aggregate(results: readonly SimResult[]): ScenarioStats {
  const bossWinByLevel = new Map<number, { won: number; total: number }>()
  for (const r of results) {
    for (const b of r.bossBattles) {
      const entry = bossWinByLevel.get(b.level) ?? { won: 0, total: 0 }
      bossWinByLevel.set(b.level, { won: entry.won + (b.won ? 1 : 0), total: entry.total + 1 })
    }
  }
  const dist = [0, 1, 2, 3].map((n) => rate(results.map((r) => r.bossLosses === n)))
  const totalStars = results.reduce((sum, r) => sum + r.stars.count, 0)
  const totalTurns = results.reduce((sum, r) => sum + r.weaknessOffered.turns, 0)
  const tutorialRuns = results.filter((r) => r.finalSave.tutorial.firstBattleDone)
  return {
    runs: results.length,
    firstTryClear: rate(results.map((r) => r.firstTryClear)),
    bossFirstTryWin: rate(results.map((r) => r.bossFirstTryWin)),
    stage1FirstTry: rate(results.map((r) => (r.zakoLossesByStage[0] ?? 0) === 0)),
    cleared: rate(results.map((r) => r.cleared)),
    bossLossMean: mean(results.map((r) => r.bossLosses)),
    bossLossDist: [
      dist[0] ?? 0,
      dist[1] ?? 0,
      dist[2] ?? 0,
      dist[3] ?? 0,
      rate(results.map((r) => r.bossLosses >= 4)),
    ],
    bossLoss3Plus: rate(results.map((r) => r.bossLosses >= 3)),
    zakoLossMean: mean(results.map(zakoLossesOf)),
    zakoLoss1Plus: rate(results.map((r) => zakoLossesOf(r) >= 1)),
    noDamageClear: rate(
      results.map(
        (r) =>
          r.cleared && Object.values(r.finalSave.records).some((rec) => rec.boss?.noDamageClear),
      ),
    ),
    questionsMean: mean(results.map((r) => r.questions)),
    questionsP90: percentile90(results.map((r) => r.questions)),
    firstBossLevelMean: mean(
      results.flatMap((r) => (r.firstBossLevel === null ? [] : [r.firstBossLevel])),
    ),
    clearLevelMean: mean(results.flatMap((r) => (r.clearLevel === null ? [] : [r.clearLevel]))),
    bossWinByLevel,
    spellsMean: {
      iyashi: mean(results.map((r) => r.spellsCast.iyashi)),
      miyaburu: mean(results.map((r) => r.spellsCast.miyaburu)),
      futatsukeshi: mean(results.map((r) => r.spellsCast.futatsukeshi)),
      yobinaoshi: mean(results.map((r) => r.spellsCast.yobinaoshi)),
      mamorinotate: mean(results.map((r) => r.spellsCast.mamorinotate)),
    },
    shieldBlocksMean: mean(results.map((r) => r.shieldBlocks)),
    rareMetRate: 0,
    zakoBattleQuestionsMean: mean(results.flatMap((r) => r.zakoBattleQuestions)),
    stageQuestionsMean: mean(results.flatMap((r) => (r.cleared ? r.questionsByStage : []))),
    missionRates: (() => {
      const cleared = results.filter((r) => r.cleared)
      const shape = cleared[0]?.missionsByStage ?? []
      return shape.map((stage, i) =>
        stage.map((_, k) => rate(cleared.map((r) => r.missionsByStage[i]?.[k] ?? false))),
      )
    })(),
    stageQuestionsMax: (() => {
      const cleared = results.filter((r) => r.cleared)
      const stages = cleared[0]?.questionsByStage.length ?? 0
      return Math.max(
        0,
        ...Array.from({ length: stages }, (_, i) =>
          mean(cleared.map((r) => r.questionsByStage[i] ?? 0)),
        ),
      )
    })(),
    skillsMean: mean(results.map((r) => r.skills.used)),
    preparedLostRate: (() => {
      const total = results.reduce((sum, r) => sum + r.skills.total, 0)
      return total === 0 ? 0 : results.reduce((sum, r) => sum + r.skills.lost, 0) / total
    })(),
    star1Rate: (() => {
      const total = results.reduce((sum, r) => sum + r.chosenStars.reduce((a, b) => a + b, 0), 0)
      return total === 0 ? 0 : results.reduce((sum, r) => sum + r.chosenStars[0], 0) / total
    })(),
    bossWinQuestionsMean: mean(results.flatMap((r) => r.bossWinQuestions ?? [])),
    bossQuick: rate(
      results.flatMap((r) => (r.bossWinQuestions === null ? [] : [r.bossWinQuestions <= 2])),
    ),
    tutorialWeaknessHit: rate(tutorialRuns.map((r) => r.tutorial.weaknessHit)),
    tutorialLossMean: mean(results.map((r) => r.tutorial.losses)),
    drawnStarsMean:
      totalStars === 0 ? 0 : results.reduce((sum, r) => sum + r.stars.drawnSum, 0) / totalStars,
    shownStarsMean:
      totalStars === 0 ? 0 : results.reduce((sum, r) => sum + r.stars.shownSum, 0) / totalStars,
    starMismatch:
      totalStars === 0 ? 0 : results.reduce((sum, r) => sum + r.stars.mismatches, 0) / totalStars,
    weaknessOffered:
      totalTurns === 0
        ? 0
        : results.reduce((sum, r) => sum + r.weaknessOffered.offered, 0) / totalTurns,
    capped: results.filter((r) => r.capped).length,
  }
}

/** 1回ごとのシード。シナリオをまたいで同じ列を使う（シナリオ同士の差を比べやすくするため） */
function runSeed(seed: number, i: number): number {
  return (Math.imul(seed, 1_000_003) + i) >>> 0
}

function contextFor(
  s: Scenario,
  options: SimOptions,
  cache: Map<string, GameContext>,
): GameContext {
  const key = JSON.stringify([s.genreSet, s.stock, s.balance ?? {}, s.noCharge ?? false])
  const cached = cache.get(key)
  if (cached !== undefined) return cached
  const balance: Balance = { ...options.balance, ...s.balance }
  const base = options.base
  const withQuestions =
    s.genreSet === 'production' ? base : syntheticContent(base, s.genreSet, s.stock, balance)
  const content = s.noCharge === true ? withoutCharge(withQuestions) : withQuestions
  const ctx = createGameContext(content, balance)
  cache.set(key, ctx)
  return ctx
}

/** 続けて遊ぶエリアごとに、シードをずらす値 */
const AREA_SEED_STEP = 7919

/** シナリオを回して、エリアごとに集計する（森 → エリア2 → エリア3 と、前のエリアをはじめてクリアした save で続ける） */
export function runScenario(
  s: Scenario,
  options: SimOptions,
  ctx: GameContext,
): Map<SimAreaId, ScenarioStats> {
  if (s.party === 'best') return runBest(s, options, ctx)
  const byWhistle = s.party === 'whistle'
  const wanted = options.areas ?? ['forest']
  const last = Math.max(...wanted.map((a) => SIM_AREA_IDS.indexOf(a)))
  const chain = SIM_AREA_IDS.slice(0, last + 1).filter((id) => ctx.index.areaById.has(id))
  const policy = { ...s.policy, knowledge: knowledgeOf(s.player) }
  // 難易度はプレイヤーの設定なので、シナリオの難易度の新しいプレイヤーから始める
  const fresh = newSave({
    id: 'sim',
    now: 0,
    name: 'sim',
    difficulty: s.difficulty,
    display: 'kanji',
  })
  const byArea = new Map<SimAreaId, SimResult[]>()
  // 笛の行：エリアの頭で吹いた回数・顔ぶれの数・顔ぶれの いちばん低い Lv、クリアしたときの かけら（M20 の D12）
  const notes = new Map<
    SimAreaId,
    { blows: number[]; size: number[]; low: number[]; shards: number[] }
  >()
  // 集計する最初のエリア。そこに着くまでは集計しないので、とっておいた save があれば遊ばない（sim-cache.ts）
  const firstWanted = chain.findIndex((id) => wanted.includes(id))
  const shelf =
    options.arrivals === undefined || firstWanted <= 0
      ? undefined
      : options.arrivals.shelf({
          kind: 'scenario',
          scenario: s,
          seed: options.seed,
          maxQuestions: options.maxQuestions,
          chain: chain.slice(0, firstWanted + 1),
          content: prefixContentKey(ctx, chain.slice(0, firstWanted)),
        })
  for (let i = 0; i < options.runs; i++) {
    let save = fresh
    let from = 0
    const kept = shelf?.get(i)
    if (kept === null) continue
    if (kept !== undefined) {
      save = kept
      from = firstWanted
    }
    for (const [k, areaId] of chain.entries()) {
      if (k < from) continue
      if (k === firstWanted && kept === undefined) shelf?.set(i, save)
      const head = byWhistle
        ? withWhistles(save, ctx, chain, areaId, (runSeed(options.seed, i) + k) >>> 0)
        : { save: withAddedCompanions(save, ctx, chain, areaId), party: undefined, blows: 0 }
      const result = simulateArea({
        ctx,
        policy,
        seed: (runSeed(options.seed, i) + k * AREA_SEED_STEP) >>> 0,
        areaId,
        maxQuestions: options.maxQuestions,
        save: head.save,
        ...(head.party === undefined ? {} : { party: head.party }),
        whistle: byWhistle,
        training: s.training === true,
      })
      if (byWhistle) {
        const n = notes.get(areaId) ?? { blows: [], size: [], low: [], shards: [] }
        // 顔ぶれと いちばん低い Lv は、エリアを終えたとき（ぬしに勝った／打ち切り）の値
        const end = result.finalSave
        n.blows.push(head.blows + result.whistleBlows)
        n.size.push(end.progress.party.length)
        n.low.push(
          Math.min(
            ...end.progress.party.map((id) =>
              levelFromExp(end.progress.companions.find((c) => c.id === id)?.exp ?? 0, ctx.balance),
            ),
            99,
          ),
        )
        n.shards.push(result.finalSave.progress.shards)
        notes.set(areaId, n)
      }
      byArea.set(areaId, [...(byArea.get(areaId) ?? []), result])
      if (!result.cleared) {
        // 集計する最初のエリアに着かなかった回も覚えておく（次も同じ所で止まる）
        if (k < firstWanted && kept === undefined) shelf?.set(i, null)
        break
      }
      save = result.finalSave
    }
  }
  return new Map(
    wanted.flatMap((area) => {
      const results = byArea.get(area)
      if (results === undefined) return []
      const rareId = ctx.index.areaById.get(area)?.rareMonsterId
      const rareMetRate =
        rareId === undefined
          ? 0
          : rate(results.map((r) => r.finalSave.bestiary[rareId] !== undefined))
      const n = notes.get(area)
      const trained = results.reduce((sum, r) => sum + r.training.runs, 0)
      const trainingLabel =
        s.training !== true
          ? undefined
          : `修行${num(trained / results.length)}回 1回${num(
              results.reduce((sum, r) => sum + r.training.questions, 0) / Math.max(1, trained),
            )}問 1回の負${num(
              results.reduce((sum, r) => sum + r.training.losses, 0) / Math.max(1, trained),
            )}`
      const partyLabel =
        n === undefined
          ? trainingLabel
          : `笛${num(mean(n.blows))}回 ${num(mean(n.size))}匹 ｸﾘｱ時の低Lv${num(mean(n.low.filter((x) => x < 99)))} ｸﾘｱ時かけら${num(mean(n.shards))}`
      return [
        [
          area,
          {
            ...aggregate(results),
            rareMetRate,
            ...(partyLabel === undefined ? {} : { partyLabel }),
          },
        ] as const,
      ]
    }),
  )
}

/**
 * エリアの頭で、PARTY_SIZE_BY_AREA の数まで仲間を足す（M19 の N17。呼び笛で仲間が増える前提）。
 * そのエリアまでのザコから ADDED_SKILL_ORDER の順に選び、経験値は今いる仲間のいちばん多い子にそろえる。
 * 森の頭（まだ仲間がいない）は、知恵比べで仲間になる子（area.tutorialMonsterId）を先に入れてから足す
 * （仲間がいると、知恵比べで入った子は顔ぶれに入らないため。森のステージ1から2匹になる近似）
 */
export function withAddedCompanions(
  save: Save,
  ctx: GameContext,
  chain: readonly SimAreaId[],
  area: SimAreaId,
): Save {
  const want = PARTY_SIZE_BY_AREA[area]
  const first = ctx.index.areaById.get(area)?.tutorialMonsterId
  const joinsLater =
    save.progress.companions.length === 0 && !save.tutorial.firstBattleDone && first !== undefined
  const upto = chain.slice(0, chain.indexOf(area) + 1)
  const zako = [
    ...new Set(
      upto.flatMap((id) => ctx.index.areaById.get(id)?.stages.flatMap((st) => st.monsterIds) ?? []),
    ),
  ]
  const owned = save.progress.companions.map((c) => c.id)
  const exp = Math.max(0, ...save.progress.companions.map((c) => c.exp))
  const added: string[] = joinsLater ? [first] : []
  for (const skill of ADDED_SKILL_ORDER) {
    if (save.progress.party.length + added.length >= want) break
    const id = zako.find(
      (m) =>
        !owned.includes(m) && !added.includes(m) && ctx.index.monsterById.get(m)?.skill === skill,
    )
    if (id !== undefined) added.push(id)
  }
  // こうたい を覚えていれば、控えの仲間（前のエリアのザコ、まだ仲間でない子）を KOUTAI_RESERVE_SIZE 匹まで足す（M27 の D5）。
  // 判定の顔ぶれは3匹だけなので、足さないと こうたい で来られる子がいない
  const learned = save.progress.clearedAreaIds.length >= ctx.balance.spells.koutai.learnAfterClears
  const before = chain[chain.indexOf(area) - 1]
  const reserveFrom =
    before === undefined
      ? []
      : (ctx.index.areaById.get(before)?.stages.flatMap((st) => st.monsterIds) ?? [])
  const reserve = learned
    ? [...new Set(reserveFrom)]
        .filter((m) => !owned.includes(m) && !added.includes(m))
        .slice(0, KOUTAI_RESERVE_SIZE)
    : []
  if (added.length === 0 && reserve.length === 0) return save
  return {
    ...save,
    progress: {
      ...save.progress,
      companions: [
        ...save.progress.companions,
        ...added.map((id) => ({ id, exp, visits: 1 })),
        // 控えは連れていない間、経験値が notTakenExpRate しか入らない（run.ts の awardExp）。顔ぶれと同じ経験値にすると楽な側にずれる
        ...reserve.map((id) => ({
          id,
          exp: Math.floor(exp * ctx.balance.party.notTakenExpRate),
          visits: 1,
        })),
      ],
      party: [...save.progress.party, ...added],
    },
  }
}

/**
 * 笛の行（M20 の D12）：エリアの頭（ステージ一覧）で、かけらが足りるだけ、前のエリアまでの いちばん後のエリアで吹き、
 * Lv の高い順に3匹を顔ぶれにする。森の頭では吹かない（1回目の笛は simulateArea がステージ1のクリアで吹く）
 */
export function withWhistles(
  save: Save,
  ctx: GameContext,
  chain: readonly SimAreaId[],
  area: SimAreaId,
  seed: number,
): { save: Save; party: string[] | undefined; blows: number } {
  let current = save
  const blowAt = chain
    .slice(0, chain.indexOf(area))
    .reverse()
    .map((id) => ctx.index.areaById.get(id))
    .find((a) => a !== undefined && whistleBlock(current, a, ctx) !== 'noCandidate')
  let rng = seedRng(seed)
  let blows = 0
  while (blowAt !== undefined && whistleBlock(current, blowAt, ctx) === null) {
    const [roll, next] = nextInt(rng, 0, 2 ** 30)
    rng = next
    const blown = step(
      current,
      { type: 'blowWhistle', areaId: blowAt.id, seed: roll, seq: current.eventSeq },
      ctx,
    )
    if (blown === current) break
    current = blown
    blows += 1
  }
  const party = current.progress.companions.length === 0 ? undefined : topParty(current)
  return { save: current, party, blows }
}

/** シナリオの難易度の新しいプレイヤー */
const freshFor = (s: Scenario): Save =>
  newSave({ id: 'sim', now: 0, name: 'sim', difficulty: s.difficulty, display: 'kanji' })

/** first（実態の顔ぶれ）で、そのエリアに着いたときの仲間の経験値の平均（best の開始の経験値。D13） */
function arrivalExp(
  s: Scenario,
  options: SimOptions,
  ctx: GameContext,
  chain: readonly SimAreaId[],
): Map<SimAreaId, number> {
  const policy = { ...s.policy, knowledge: knowledgeOf(s.player) }
  const sums = new Map<SimAreaId, number[]>()
  // 集計する最初のエリアに着いたときの save を とっておく（runScenario と同じ。sim-cache.ts）
  const wanted = options.areas ?? ['forest']
  const firstWanted = chain.findIndex((id) => wanted.includes(id))
  const shelf =
    options.arrivals === undefined || firstWanted <= 0
      ? undefined
      : options.arrivals.shelf({
          kind: 'bestExp',
          scenario: s,
          seed: options.seed,
          maxQuestions: options.maxQuestions,
          chain: chain.slice(0, firstWanted + 1),
          content: prefixContentKey(ctx, chain.slice(0, firstWanted)),
        })
  for (let i = 0; i < Math.min(options.runs, BEST_EXP_RUNS); i++) {
    let save = freshFor(s)
    let from = 0
    const kept = shelf?.get(i)
    if (kept === null) continue
    if (kept !== undefined) {
      save = kept
      from = firstWanted
    }
    for (const [k, areaId] of chain.entries()) {
      if (k < from) continue
      if (k === firstWanted && kept === undefined) shelf?.set(i, save)
      const exp = Math.max(0, ...save.progress.companions.map((c) => c.exp))
      sums.set(areaId, [...(sums.get(areaId) ?? []), exp])
      // いちばん奥のエリアは、着いたときの経験値だけが要る（遊ばない）
      if (k === chain.length - 1) break
      const result = simulateArea({
        ctx,
        policy,
        seed: (runSeed(options.seed, i) + k * AREA_SEED_STEP) >>> 0,
        areaId,
        maxQuestions: options.maxQuestions,
        save: withAddedCompanions(save, ctx, chain, areaId),
      })
      if (!result.cleared) {
        if (k < firstWanted && kept === undefined) shelf?.set(i, null)
        break
      }
      save = result.finalSave
    }
  }
  return new Map([...sums.entries()].map(([a, v]) => [a, Math.floor(mean(v))]))
}

/** そのエリアで組めるなら、組の仲間の ID（スキルの型ごとに、そのエリアまでのザコ・前の ぬし から最初の子） */
function groupMembers(
  ctx: GameContext,
  chain: readonly SimAreaId[],
  area: SimAreaId,
  slots: (typeof BEST_GROUPS)[number]['slots'],
): string[] | null {
  const upto = chain.slice(0, chain.indexOf(area) + 1)
  const areas = upto.flatMap((id) => ctx.index.areaById.get(id) ?? [])
  const zako = [...new Set(areas.flatMap((a) => a.stages.flatMap((st) => st.monsterIds)))]
  const bosses = areas.slice(0, -1).map((a) => a.bossId)
  const picked: string[] = []
  for (const slot of slots) {
    const pool = slot === 'boss' ? bosses : zako
    const id = pool.find(
      (m) =>
        !picked.includes(m) && (slot === 'boss' || ctx.index.monsterById.get(m)?.skill === slot),
    )
    if (id === undefined) return null
    picked.push(id)
  }
  return picked
}

/**
 * best（参考）：エリアごとに開始の save を作り（前のエリアまでクリア・チュートリアル済み・候補の仲間は全員同じ経験値）、
 * 組ごとに回して、ボス初挑戦の勝率がいちばん高い組を採る（M19 の D13。計画レビュー（EN）の必須4）
 */
function runBest(
  s: Scenario,
  options: SimOptions,
  ctx: GameContext,
): Map<SimAreaId, ScenarioStats> {
  const wanted = options.areas ?? ['forest']
  const last = Math.max(...wanted.map((a) => SIM_AREA_IDS.indexOf(a)))
  const chain = SIM_AREA_IDS.slice(0, last + 1).filter((id) => ctx.index.areaById.has(id))
  const exps = arrivalExp(s, options, ctx, chain)
  const policy = { ...s.policy, knowledge: knowledgeOf(s.player) }
  const out = new Map<SimAreaId, ScenarioStats>()
  for (const area of wanted) {
    if (!chain.includes(area)) continue
    const exp = exps.get(area) ?? 0
    let best: ScenarioStats | null = null
    for (const group of BEST_GROUPS) {
      const members = groupMembers(ctx, chain, area, group.slots)
      if (members === null) continue
      const base = freshFor(s)
      const start: Save = {
        ...base,
        progress: {
          ...base.progress,
          companions: members.map((id) => ({ id, exp, visits: 1 })),
          party: members,
          clearedAreaIds: chain.slice(0, chain.indexOf(area)),
        },
        tutorial: { ...base.tutorial, firstBattleDone: true },
      }
      const results = Array.from({ length: options.runs }, (_, i) =>
        simulateArea({
          ctx,
          policy,
          seed: (runSeed(options.seed, i) + chain.indexOf(area) * AREA_SEED_STEP) >>> 0,
          areaId: area,
          maxQuestions: options.maxQuestions,
          save: start,
        }),
      )
      const stats = { ...aggregate(results), partyLabel: group.label }
      if (best === null || stats.bossFirstTryWin > best.bossFirstTryWin) best = stats
    }
    if (best !== null) out.set(area, best)
  }
  return out
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const num = (x: number) => x.toFixed(1)

export function scenarioLabel(s: Scenario): string {
  const spells = { use: 'スキルあり', healOnly: 'いやしだけ', none: 'スキルなし' }[s.policy.spells]
  const party = s.party === 'best' ? '・3匹' : ''
  return `${PLAYERS[s.player].label}・${DIFFICULTY_LABELS[s.difficulty]}・${spells}${party}`
}

function row(s: Scenario, st: ScenarioStats): string {
  const dist = st.bossLossDist.map((x) => Math.round(x * 100)).join('/')
  return [
    scenarioLabel(s).padEnd(16),
    pct(st.firstTryClear).padStart(6),
    pct(st.bossFirstTryWin).padStart(6),
    pct(st.stage1FirstTry).padStart(6),
    num(st.bossLossMean).padStart(5),
    dist.padStart(14),
    pct(st.bossLoss3Plus).padStart(6),
    `${num(st.zakoLossMean)}/${pct(st.zakoLoss1Plus)}`.padStart(11),
    pct(st.noDamageClear).padStart(6),
    `${num(st.questionsMean)}/${st.questionsP90}`.padStart(10),
    num(st.firstBossLevelMean).padStart(6),
    num(st.clearLevelMean).padStart(5),
    `${num(st.spellsMean.iyashi)}/${num(st.spellsMean.miyaburu)}/${num(st.spellsMean.futatsukeshi)}`.padStart(
      14,
    ),
    `${pct(st.tutorialWeaknessHit)}/${num(st.tutorialLossMean)}`.padStart(12),
    `${num(st.drawnStarsMean)}→${num(st.shownStarsMean)}(${pct(st.starMismatch)})`.padStart(16),
    pct(st.weaknessOffered).padStart(6),
    `${num(st.skillsMean)}/${pct(st.preparedLostRate)}${st.partyLabel === undefined ? '' : ` ${st.partyLabel}`}`.padStart(
      16,
    ),
    pct(st.star1Rate).padStart(6),
    `${num(st.bossWinQuestionsMean)}/${pct(st.bossQuick)}`.padStart(12),
    `${num(st.zakoBattleQuestionsMean)}/${num(st.stageQuestionsMean)}/${num(st.stageQuestionsMax)}`.padStart(
      14,
    ),
    `${num(st.spellsMean.yobinaoshi)}/${num(st.spellsMean.mamorinotate)}/${num(st.shieldBlocksMean)}`.padStart(
      14,
    ),
    String(st.capped).padStart(4),
  ].join(' | ')
}

const HEADER = [
  '想定・難易度・スキル'.padEnd(16),
  '初見ｸﾘｱ',
  'ﾎﾞｽ初勝',
  'S1初見',
  'ﾎﾞｽ負',
  '負0/1/2/3/4+(%)',
  '3回以上',
  'ｻﾞｺ負 平均/1回+',
  'ﾉｰﾀﾞﾒ',
  '問題数 平均/90%',
  'ﾎﾞｽ着Lv',
  'ｸﾘｱLv',
  'いやし/みやぶる/ふたつけし',
  'ﾁｭｰﾄﾘｱﾙ 弱点/負',
  '★ 抽選→出題(ずれ)',
  '弱点候補',
  '仲間ｽｷﾙ/外し(組)',
  '★1選択',
  'ﾎﾞｽ問題/2問内',
  'ｻﾞｺ1戦/1ｽﾃｰｼﾞ/最大',
  'よびなおし/たて/防いだ',
  '打切',
].join(' | ')

function metricOf(st: ScenarioStats, metric: Target['metric']): number {
  switch (metric) {
    case 'bossFirstTryWin':
      return st.bossFirstTryWin
    case 'bossLoss3Plus':
      return st.bossLoss3Plus
    case 'stage1FirstTry':
      return st.stage1FirstTry
    case 'zakoLossMean':
      return st.zakoLossMean
    case 'questionsMean':
      return st.questionsMean
    case 'zakoBattleQuestionsMean':
      return st.zakoBattleQuestionsMean
    case 'stageQuestionsMean':
      return st.stageQuestionsMean
    case 'firstBossLevelMean':
      return st.firstBossLevelMean
  }
}

const COUNT_METRICS: readonly Target['metric'][] = [
  'questionsMean',
  'zakoLossMean',
  'zakoBattleQuestionsMean',
  'stageQuestionsMean',
  'firstBossLevelMean',
]

function formatMetric(value: number, metric: Target['metric']): string {
  return COUNT_METRICS.includes(metric) ? num(value) : pct(value)
}

function rangeText(t: Target): string {
  const f = (x: number) => formatMetric(x, t.metric)
  if (t.min !== undefined && t.max !== undefined) return `${f(t.min)}〜${f(t.max)}`
  if (t.max !== undefined) return `${f(t.max)} 以下`
  if (t.min !== undefined) return `${f(t.min)} 以上`
  return '-'
}

export type Ran = {
  readonly scenario: Scenario
  readonly area: SimAreaId
  readonly stats: ScenarioStats
}

export type Judgement = {
  readonly target: Target
  readonly area: SimAreaId
  readonly genreSet: GenreSet
  readonly value: number
  readonly pass: boolean
  /** 同じ条件で、いそ の スキルを いやしだけにしたときの値（参考。判定には使わない） */
  readonly healOnlyValue: number | null
}

export function judge(results: readonly Ran[]): Judgement[] {
  const sets = [
    ...new Set(results.filter((r) => r.scenario.group === 'judge').map((r) => r.scenario.genreSet)),
  ].filter((set) => JUDGED_SETS.includes(set))
  return sets.flatMap((genreSet) =>
    TARGETS.flatMap((target) => {
      const area = target.area ?? 'forest'
      const find = (spells: Scenario['policy']['spells']) =>
        results.find(
          (r) =>
            r.area === area &&
            r.scenario.group === 'judge' &&
            r.scenario.genreSet === genreSet &&
            r.scenario.player === target.player &&
            r.scenario.difficulty === target.difficulty &&
            r.scenario.party !== 'best' &&
            r.scenario.policy.spells === spells,
        )
      const found = find('use')
      if (found === undefined) return []
      const value = metricOf(found.stats, target.metric)
      const pass =
        (target.min === undefined || value >= target.min - 1e-9) &&
        (target.max === undefined || value <= target.max + 1e-9)
      const healOnly = find('healOnly')
      const healOnlyValue = healOnly === undefined ? null : metricOf(healOnly.stats, target.metric)
      return [{ target, area, genreSet, value, pass, healOnlyValue }]
    }),
  )
}

/** 割合の差の標準誤差（2つの独立な割合とみなす。同じシードの列なので実際はこれより小さい） */
function diffSe(p1: number, p2: number, n: number): number {
  return Math.sqrt((p1 * (1 - p1) + p2 * (1 - p2)) / Math.max(1, n))
}

/** 救済の許容（「ボスに3回以上負ける割合」の悪化の上限。M7 の D11） */
const RELIEF_MAX_WORSE = 0.02
/** 3匹（best）・大人・ちょうせん の ボス初挑戦の勝率の目安（K8。N16 で参考にした。合否に使わない） */
const BEST_RANGE = { min: 0.5, max: 0.75 } as const

/**
 * 仲間の基準（M19 の D13・N16）。
 * - 奥ほど辛く：実態の顔ぶれ（first）・中学年・のんびり の ボス初挑戦の勝率が、森 ≧ 洞窟 ≧ 遺跡（〇×）
 * - 3匹（best）の勝率（参考。K8 の 50〜75%）と、選んだ組
 * - 仲間の スキルの効き目：中学年・のんびり あり − なし（参考）
 */
export function partyCriteria(all: readonly Ran[]): string[] {
  const lines: string[] = []
  const judged = (area: SimAreaId) =>
    all.find(
      (r) =>
        r.area === area &&
        r.scenario.group === 'judge' &&
        JUDGED_SETS.includes(r.scenario.genreSet) &&
        r.scenario.player === 'mid' &&
        r.scenario.difficulty === 'relaxed' &&
        r.scenario.policy.spells === 'use',
    )
  const chain = SIM_AREA_IDS.map(judged)
  if (chain.every((r) => r !== undefined)) {
    const rates = chain.map((r) => r?.stats.bossFirstTryWin ?? 0)
    const pass = rates.every((x, i) => i === 0 || x <= (rates[i - 1] ?? 0) + 1e-9)
    lines.push(
      `${pass ? '〇' : '×'} 奥ほど辛く（N16）：実態の顔ぶれ・中学年・のんびり の ボス初挑戦 ${rates.map((x, i) => `${SIM_AREA_LABELS[SIM_AREA_IDS[i] ?? 'forest']} ${pct(x)}`).join(' ≧ ')}`,
    )
  }
  const ref = (area: SimAreaId, note: string, player: Scenario['player']) =>
    all.find(
      (r) =>
        r.area === area &&
        r.scenario.group === 'reference' &&
        r.scenario.note === note &&
        r.scenario.player === player,
    )
  for (const area of SIM_AREA_IDS) {
    for (const player of ['adult', 'mid'] as const) {
      const best = ref(area, REF.best, player)
      if (best === undefined) continue
      const range =
        player === 'adult'
          ? `（K8 の目安 ${pct(BEST_RANGE.min)}〜${pct(BEST_RANGE.max)}。合否に使わない）`
          : ''
      lines.push(
        `・ 3匹（${SIM_AREA_LABELS[area]}）：${PLAYERS[player].label}・${DIFFICULTY_LABELS[best.scenario.difficulty]} の ボス初挑戦 ${pct(best.stats.bossFirstTryWin)}、3回以上負ける ${pct(best.stats.bossLoss3Plus)}（組：${best.stats.partyLabel ?? '-'}）${range}`,
      )
    }
    const a = judged(area)
    const b = ref(area, REF.noSkills, 'mid')
    if (a !== undefined && b !== undefined) {
      lines.push(
        `・ 仲間の スキルの効き目（${SIM_AREA_LABELS[area]}）：中学年・のんびり あり − なし　初挑戦で勝つ ${signed((a.stats.bossFirstTryWin - b.stats.bossFirstTryWin) * 100)}pt、問題数 ${signed(a.stats.questionsMean - b.stats.questionsMean)}`,
      )
    }
  }
  return lines
}

const signed = (x: number, digits = 1) => `${x >= 0 ? '+' : ''}${x.toFixed(digits)}`

/**
 * M15 の呪文と ためる攻撃の基準（D9）。
 * - 救済（エリア3）：低学年・中学年・のんびりの3回以上負ける割合 たてあり − なし（上がらない。＋2pt 以内）
 * - ためる攻撃の重さ（エリア2）：中学年・のんびり あり − なし（初挑戦で勝つ割合・3回以上負ける割合。記録）
 * - よびなおし の悪用：大人・ちょうせん の問題数 あり − なし（エリアごと。記録）
 */
export function newSpellCriteria(all: readonly Ran[]): string[] {
  const lines: string[] = []
  const judged = (area: SimAreaId, player: Scenario['player']) =>
    all.find(
      (r) =>
        r.area === area &&
        r.scenario.group === 'judge' &&
        JUDGED_SETS.includes(r.scenario.genreSet) &&
        r.scenario.player === player &&
        r.scenario.difficulty === 'relaxed' &&
        r.scenario.policy.spells === 'use',
    )
  const ref = (area: SimAreaId, note: string, player: Scenario['player']) =>
    all.find(
      (r) =>
        r.area === area &&
        r.scenario.group === 'reference' &&
        r.scenario.note === note &&
        r.scenario.player === player,
    )
  for (const player of ['low', 'mid'] as const) {
    const a = judged('ruins', player)
    const b = ref('ruins', REF.noShield, player)
    if (a === undefined || b === undefined) continue
    const d = a.stats.bossLoss3Plus - b.stats.bossLoss3Plus
    const se = diffSe(a.stats.bossLoss3Plus, b.stats.bossLoss3Plus, a.stats.runs)
    lines.push(
      `${d <= RELIEF_MAX_WORSE + 1e-9 ? '〇' : '×'} 救済（エリア3）：${PLAYERS[player].label}・のんびりの3回以上負ける割合 たてあり ${pct(a.stats.bossLoss3Plus)} − なし ${pct(b.stats.bossLoss3Plus)} = ${signed(d * 100)}pt（標準誤差 ${(se * 100).toFixed(1)}pt。+2pt 以内）`,
    )
  }
  for (const area of [
    'cave',
    'ruins',
    'fruit',
    'snow',
    'festival',
    'factory',
    'observatory',
    'library',
    'volcano',
  ] as const) {
    const a = judged(area, 'mid')
    const b = ref(area, REF.noCharge, 'mid')
    if (a === undefined || b === undefined) continue
    lines.push(
      `・ ためる攻撃の重さ（${SIM_AREA_LABELS[area]}）：中学年・のんびり あり − なし　初挑戦で勝つ ${signed((a.stats.bossFirstTryWin - b.stats.bossFirstTryWin) * 100)}pt、3回以上負ける ${signed((a.stats.bossLoss3Plus - b.stats.bossLoss3Plus) * 100)}pt`,
    )
  }
  for (const area of SIM_AREA_IDS) {
    const a = ref(area, 'よびなおしあり（大人・ちょうせん）', 'adult')
    const b = ref(area, REF.noReroll, 'adult')
    if (a === undefined || b === undefined) continue
    lines.push(
      `・ よびなおし の悪用（${SIM_AREA_LABELS[area]}）：大人・ちょうせん の問題数 あり ${num(a.stats.questionsMean)} ／ なし ${num(b.stats.questionsMean)}（差 ${signed(a.stats.questionsMean - b.stats.questionsMean)}）、弱点候補 ${pct(a.stats.weaknessOffered)} ／ ${pct(b.stats.weaknessOffered)}`,
    )
  }
  return lines
}

/** ミッションの短い名前（sim の表に使う） */
export function missionLabel(m: Mission): string {
  switch (m.kind) {
    case 'noMiss':
      return '間違えずに'
    case 'quick':
      return `${m.questions}問以内`
    case 'combo':
      return `コンボ${m.combo}`
    case 'weakness':
      return `弱点で${m.count}回`
    case 'stars':
      return `★${m.stars}以上に${m.count}問`
    case 'genre':
      return `${m.genre}に${m.count}問`
    case 'variety':
      return `${m.count}種類のジャンル`
    case 'skill':
      return `仲間のスキル${m.count}回`
    case 'keepHp':
      return '仲間のHP半分以上'
  }
}

/** pnpm sim の出力の全文 */
export function runSim(options: SimOptions): string {
  const cache = new Map<string, GameContext>()
  const only = options.only
  const areas = options.areas ?? ['forest']
  const results: Ran[] = scenarios(options.questions)
    .filter(
      (s) => only === undefined || `${scenarioLabel(s)} ${s.note} ${s.genreSet}`.includes(only),
    )
    .flatMap((scenario) => {
      const byArea = runScenario(scenario, options, contextFor(scenario, options, cache))
      // シナリオごとに書く（途中で止めても、そこまでの とっておきは残る）
      options.arrivals?.flush()
      return [...byArea.entries()].map(([area, stats]) => ({ scenario, area, stats }))
    })
  const areaTag = (area: SimAreaId) => (areas.length > 1 ? `【${SIM_AREA_LABELS[area]}】` : '')
  const lines: string[] = []
  lines.push(
    `pnpm sim（シード ${options.seed}、各シナリオ ${options.runs} 回、打ち切り ${options.maxQuestions} 問${only === undefined ? '' : `、絞り込み「${only}」`}、エリア ${areas.map((a) => SIM_AREA_LABELS[a]).join('・')}）`,
    '方針（★の先出しオン）：子どもは★がいちばん低い候補、大人は期待ダメージが最大の候補。仲間の スキルは使えたら すぐ',
    '  （低学年は顔が光ってから）。顔ぶれは森2匹・洞窟と遺跡3匹（エリアの頭で足す。N17）。ボスに負けたら「もういちど」、難易度は変えない',
    '',
    '■ 合格の目安（design.md 7.3。いそ の スキルありで判定し、いやしだけの値を参考に並べる）',
  )
  const judgements = judge(results)
  const criteria = partyCriteria(results)
  const spellCriteria = newSpellCriteria(results)
  if (criteria.length > 0) {
    // 先に出す（合格の目安の見出しの下に、仲間の基準を並べる）
    lines.push('  [仲間の基準（M19 の D13・N16）]', ...criteria.map((c) => `    ${c}`))
  }
  if (spellCriteria.length > 0) {
    lines.push(
      '  [まもりのたて・よびなおし・ためる攻撃 の基準（M15 の D9）]',
      ...spellCriteria.map((c) => `    ${c}`),
    )
  }
  for (const set of [...new Set(judgements.map((j) => j.genreSet))]) {
    lines.push(`  [${GENRE_SET_LABELS[set]}・在庫は目標の数]`)
    for (const j of judgements.filter((x) => x.genreSet === set && areas.includes(x.area))) {
      const who = `${areaTag(j.area)}${PLAYERS[j.target.player].label}・${DIFFICULTY_LABELS[j.target.difficulty]}`
      lines.push(
        `    ${j.pass ? '〇' : '×'} ${who}：${j.target.label} ${formatMetric(j.value, j.target.metric)}（目安 ${rangeText(j.target)}）${j.healOnlyValue === null ? '' : `　いやしだけなら ${formatMetric(j.healOnlyValue, j.target.metric)}`}`,
      )
    }
  }

  for (const area of areas) {
    const judgeResults = results.filter((r) => r.scenario.group === 'judge' && r.area === area)
    for (const set of [...new Set(judgeResults.map((r) => r.scenario.genreSet))]) {
      const kind = JUDGED_SETS.includes(set) ? '判定のシナリオ' : '参考の組（判定しない）'
      lines.push('', `■ ${areaTag(area)}${kind}：${GENRE_SET_LABELS[set]}`, `  ${HEADER}`)
      for (const r of judgeResults.filter((x) => x.scenario.genreSet === set)) {
        lines.push(`  ${row(r.scenario, r.stats)}`)
      }
      // 打ち切り（最後まで勝てずに、問題数の上限に達した回）。1回でもあれば詰まる人がいる（M28 の A2 のレビュー）
      const cutOff = judgeResults
        .filter((x) => x.scenario.genreSet === set && x.stats.cleared < 1)
        .map((x) => `${scenarioLabel(x.scenario).trim()} ${pct(1 - x.stats.cleared)}`)
        .join('、')
      lines.push(`  打ち切り（クリアできなかった回）：${cutOff === '' ? 'なし' : cutOff}`)
      lines.push('', '  いそ の スキルの重要度（あり − なし）：初見クリア率 ／ 3回以上負ける割合')
      for (const r of judgeResults.filter(
        (x) => x.scenario.genreSet === set && x.scenario.policy.spells === 'use',
      )) {
        const none = judgeResults.find(
          (x) =>
            x.scenario.genreSet === set &&
            x.scenario.player === r.scenario.player &&
            x.scenario.difficulty === r.scenario.difficulty &&
            x.scenario.policy.spells === 'none',
        )
        if (none === undefined) continue
        const d1 = (r.stats.firstTryClear - none.stats.firstTryClear) * 100
        const d2 = (r.stats.bossLoss3Plus - none.stats.bossLoss3Plus) * 100
        const who = `${PLAYERS[r.scenario.player].label}・${DIFFICULTY_LABELS[r.scenario.difficulty]}`
        lines.push(
          `    ${who.padEnd(10)} ${d1 >= 0 ? '+' : ''}${d1.toFixed(1)}pt ／ ${d2 >= 0 ? '+' : ''}${d2.toFixed(1)}pt`,
        )
      }
      lines.push('', '  キノコンの レベル別のボス戦の勝率（のんびり）')
      for (const r of judgeResults.filter(
        (x) =>
          x.scenario.genreSet === set &&
          x.scenario.difficulty === 'relaxed' &&
          x.scenario.player !== 'adult',
      )) {
        const levels = [...r.stats.bossWinByLevel.entries()]
          .sort((a, b) => a[0] - b[0])
          .map(([lv, w]) => `Lv${lv} ${pct(w.won / w.total)}(${w.total})`)
          .join('  ')
        lines.push(`    ${scenarioLabel(r.scenario).padEnd(16)} ${levels}`)
      }
      // レアに出会った割合（M16 の D6。初クリアまで。ステージに入るたび BALANCE.rare.chancePerStage）
      const rareRows = judgeResults.filter(
        (x) => x.scenario.genreSet === set && x.scenario.policy.spells === 'use',
      )
      if (rareRows.some((x) => x.stats.rareMetRate > 0)) {
        lines.push('', '  レアに出会った割合（スキルあり。初クリアまで）')
        lines.push(
          `    ${rareRows.map((x) => `${PLAYERS[x.scenario.player].label}・${DIFFICULTY_LABELS[x.scenario.difficulty]} ${pct(x.stats.rareMetRate)}`).join('  ')}`,
        )
      }
      // ミッションの達成率（初めてのクリアで王冠を取った割合。ボットはミッションをねらわないので低めの見積もり）
      const areaDef = options.base.areas.find((a) => a.id === area)
      const missionRows = judgeResults.filter(
        (x) => x.scenario.genreSet === set && x.scenario.policy.spells === 'use',
      )
      if (areaDef !== undefined && missionRows.length > 0) {
        lines.push(
          '',
          '  ミッションの達成率（スキルあり。初めてのクリアで王冠を取った割合。ボットはミッションをねらわない）',
        )
        areaDef.stages.forEach((stage, i) => {
          const name = i === areaDef.stages.length - 1 ? 'ボスのステージ' : `ステージ${i + 1}`
          lines.push(`    ${name}（ザコ ${stage.zakoCount}）`)
          stage.missions.forEach((m, k) => {
            const cells = missionRows
              .map(
                (x) =>
                  `${PLAYERS[x.scenario.player].label}・${DIFFICULTY_LABELS[x.scenario.difficulty]} ${pct(x.stats.missionRates[i]?.[k] ?? 0)}`,
              )
              .join('  ')
            lines.push(`      ${missionLabel(m).padEnd(14)} ${cells}`)
          })
        })
      }
    }

    const refResults = results.filter((r) => r.scenario.group === 'reference' && r.area === area)
    if (refResults.length > 0) {
      const set = refResults[0]?.scenario.genreSet
      lines.push(
        '',
        `■ ${areaTag(area)}参考のシナリオ（${set === undefined ? '' : GENRE_SET_LABELS[set]}。難易度は名前のとおり）`,
      )
      lines.push(`  ${'条件'.padEnd(22)} | ${HEADER}`)
      for (const r of refResults) {
        lines.push(`  ${r.scenario.note.padEnd(22)} | ${row(r.scenario, r.stats)}`)
      }
    }
  }
  lines.push(
    '',
    '列の意味：初見ｸﾘｱ＝一度も負けずにクリア、ﾎﾞｽ負＝ボスへの敗北数の平均、問題数＝新しいプレイヤーから初クリアまで（チュートリアル戦を含む）、',
    '  ｻﾞｺ負＝ザコへの敗北数の平均／1回以上負けた割合（チュートリアル戦を除く）、ﾉｰﾀﾞﾒ＝初クリアがノーダメージだった割合、',
    '  ｻﾞｺ1戦/1ｽﾃｰｼﾞ/最大＝ザコ1戦の問題数・1ステージの問題数の平均・いちばん多いステージの平均、よびなおし/たて/防いだ＝唱えた回数と、たてで防いだ回数の平均、',
    '  ﾁｭｰﾄﾘｱﾙ 弱点/負＝チュートリアル戦で弱点を突けた割合／チュートリアル戦で負けた回数の平均、★＝抽選した★と実際に出した★の平均、弱点候補＝敵の弱点が候補にあったターンの割合（チュートリアル戦を除く）',
  )
  return `${lines.join('\n')}\n`
}
