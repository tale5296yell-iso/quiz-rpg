// pnpm sim のテスト（M2 の C21）。子プロセスを起動せず、runSim を直接呼ぶ。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseContent } from '../src/data/parseContent.ts'
import type { Content } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { newSave } from '../src/game/save.ts'
import type { SimResult } from '../src/game/simulate.ts'
import { readRawContent } from './lib/fs-content.ts'
import { withSimAreas } from './lib/sim-areas.ts'
import { scenarios, TARGETS } from './lib/sim-config.ts'
import { firstAreaWeaknessGenres, syntheticQuestions } from './lib/sim-content.ts'
import { aggregate, judge, percentile90, runSim, type ScenarioStats } from './lib/sim-report.ts'

function productionContent(): Content {
  const result = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (result.content === null) throw new Error('src/data にエラーがあります')
  return result.content
}

describe('runSim', () => {
  it('同じ引数なら同じ出力で、判定とチュートリアルの重要度を含む', () => {
    const options = {
      base: productionContent(),
      balance: BALANCE,
      questions: 'synthetic' as const,
      runs: 3,
      seed: 1,
      maxQuestions: 200,
    }
    const first = runSim(options)
    expect(runSim(options)).toBe(first)
    expect(first).toContain('■ 合格の目安')
    expect(first).toContain('チュートリアルの重要度')
    expect(first).toContain('■ 参考のシナリオ')
    // 判定は v0.1 の形（11ジャンル）だけで、森の目安と、M7 の基準（救済1つ・★1 の悪用2つ）。1回目のプレイテストの形は参考
    const forestTargets = TARGETS.filter((t) => (t.area ?? 'forest') === 'forest')
    expect(first.match(/^ {4}[〇×] /gmu)).toHaveLength(forestTargets.length + 3)
    expect(first).toContain('■ 参考の組（判定しない）')
  }, 60_000)

  it('エリア2・3 は森から続けて遊び、エリアごとに判定する（M15 の D9）', () => {
    const out = runSim({
      base: productionContent(),
      balance: BALANCE,
      questions: 'synthetic',
      runs: 2,
      seed: 1,
      maxQuestions: 300,
      only: '中学年・のんびり・呪文あり',
      areas: ['forest', 'cave', 'ruins'],
    })
    expect(out).toContain('【エリア2（海辺の洞窟）】')
    expect(out).toContain('【エリア3（仮）】')
    expect(out).toContain('ボスに着く Lv')
  }, 60_000)
})

describe('仮のエリア（M16 の D6）', () => {
  it('本物の洞窟（order 2）があれば、仮のエリア2 は足さず、まだない遺跡（order 3）だけを足す', () => {
    const areas = withSimAreas(productionContent()).areas
    expect(areas.filter((a) => a.order === 2).map((a) => [a.id, a.bossId])).toEqual([
      ['cave', 'oodakon-cave'],
    ])
    expect(areas.filter((a) => a.order === 3)).toHaveLength(1)
  })
})

describe('シナリオ', () => {
  it('判定のシナリオは、2つの組 × 想定3 × 難易度3 × 呪文（あり・いやしだけ・なし）', () => {
    const judge = scenarios('synthetic').filter((s) => s.group === 'judge')
    expect(judge).toHaveLength(2 * 3 * 3 * 3)
    expect(scenarios('production').filter((s) => s.group === 'judge')).toHaveLength(3 * 3 * 3)
  })
})

describe('合成の問題（D21）', () => {
  it('1回目のプレイテストの組は、森の弱点の手作業ジャンル（今は6つ）', () => {
    expect(firstAreaWeaknessGenres(productionContent()).sort()).toEqual(
      ['geijutsu', 'ikimono', 'nazonazo', 'rekishi', 'rika', 'tabemono'].sort(),
    )
  })

  it('在庫 target は★ごとに 5/4/4/3/2、deep は各枠200問。さんすうは作らない', () => {
    const target = syntheticQuestions(['ikimono', 'sansu'], 'target', BALANCE)
    expect([1, 2, 3, 4, 5].map((s) => target.filter((q) => q.stars === s).length)).toEqual([
      5, 4, 4, 3, 2,
    ])
    expect(syntheticQuestions(['rika'], 'deep', BALANCE)).toHaveLength(200 * 5)
    expect(new Set(target.map((q) => q.id)).size).toBe(target.length)
  })
})

describe('集計と判定', () => {
  it('90パーセンタイル', () => {
    expect(percentile90([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(9)
    expect(percentile90([])).toBe(0)
  })

  it('ボスへの敗北数の分布と、3回以上の割合（ザコへの敗北は数えない）', () => {
    const result = (bossLosses: number, zakoLosses: number): SimResult => ({
      cleared: true,
      firstTryClear: bossLosses + zakoLosses === 0,
      bossLosses,
      zakoLosses,
      zakoLossesByStage: [zakoLosses],
      bossFirstTryWin: bossLosses === 0,
      questions: 10,
      firstBossLevel: 3,
      clearLevel: 3,
      bossBattles: [],
      spellsCast: {
        iyashi: 0,
        miyaburu: 0,
        futatsukeshi: 0,
        hinotama: 0,
        yobinaoshi: 0,
        mamorinotate: 0,
      },
      zakoBattleQuestions: [3, 5],
      questionsByStage: [10],
      shieldBlocks: 0,
      missionsByStage: [[true, false, false]],
      special: { prepared: 0, lost: 0, total: 0 },
      chosenStars: [0, 0, 0, 0, 0],
      bossWinQuestions: null,
      tutorial: { weaknessHit: true, losses: 0 },
      stars: { drawnSum: 0, shownSum: 0, mismatches: 0, count: 0 },
      weaknessOffered: { turns: 0, offered: 0 },
      capped: false,
      finalSave: newSave({ id: 's', now: 0, name: 's', difficulty: 'relaxed', display: 'kanji' }),
    })
    const stats = aggregate([result(0, 2), result(1, 0), result(3, 0), result(5, 1)])
    expect(stats.bossLossDist).toEqual([0.25, 0.25, 0, 0.25, 0.25])
    expect(stats.bossLoss3Plus).toBe(0.5)
    expect(stats.firstTryClear).toBe(0)
    expect(stats.bossLossMean).toBe(2.25)
    expect(stats.zakoLossMean).toBe(0.75)
    expect(stats.zakoLoss1Plus).toBe(0.5)
    expect(stats.noDamageClear).toBe(0)
    expect(stats.bossFirstTryWin).toBe(0.25)
    expect(stats.stage1FirstTry).toBe(0.5)
    // テンポ（M15 の D9）：ザコ1戦・1ステージの問題数
    expect(stats.zakoBattleQuestionsMean).toBe(4)
    expect(stats.stageQuestionsMean).toBe(10)
  })

  it('目安の範囲の内外を〇×にする', () => {
    const stats = (bossFirstTryWin: number, bossLoss3Plus = 0): ScenarioStats =>
      ({
        ...aggregate([]),
        bossFirstTryWin,
        bossLoss3Plus,
        stage1FirstTry: 1,
      }) satisfies ScenarioStats
    const judged = judge(
      scenarios('production')
        .filter((s) => s.group === 'judge')
        .map((scenario) => ({
          scenario,
          area: 'forest' as const,
          stats: stats(scenario.player === 'mid' ? 0.6 : 0.99, scenario.player === 'low' ? 0.2 : 0),
        })),
    )
    const first = judged.find(
      (j) => j.target.metric === 'bossFirstTryWin' && j.target.player === 'mid',
    )
    const adult = judged.find((j) => j.target.player === 'adult')
    const lowBoss = judged.find(
      (j) => j.target.player === 'low' && j.target.metric === 'bossLoss3Plus',
    )
    expect(first?.pass).toBe(true)
    // 大人のボスへの初挑戦で勝つ割合は 85% 以上なら合格（上限なし）
    expect(adult?.pass).toBe(true)
    expect(lowBoss?.pass).toBe(false)
  })
})
