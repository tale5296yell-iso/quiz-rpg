// pnpm sim のテスト（M2 の C21）。子プロセスを起動せず、runSim を直接呼ぶ。

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseContent } from '../src/data/parseContent.ts'
import type { Content } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { newSave } from '../src/game/save.ts'
import type { SimResult } from '../src/game/simulate.ts'
import { readRawContent } from './lib/fs-content.ts'
import { memoryArrivalCache } from './lib/sim-cache.ts'
import { SIM_AREA_IDS, scenarios, TARGETS } from './lib/sim-config.ts'
import { firstAreaWeaknessGenres, syntheticQuestions } from './lib/sim-content.ts'
import { lowerMedian, nonDecreasing, runGuide } from './lib/sim-guide.ts'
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
    expect(first).toContain('スキルの重要度')
    expect(first).toContain('■ 参考のシナリオ')
    // 判定は v0.1 の形（11ジャンル）だけで、森の目安。「奥ほど辛く」は3エリアそろったときだけ。1回目のプレイテストの形は参考
    const forestTargets = TARGETS.filter((t) => (t.area ?? 'forest') === 'forest')
    expect(first.match(/^ {4}[〇×] /gmu)).toHaveLength(forestTargets.length)
    expect(first).toContain('3匹（森）')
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
      only: '中学年・のんびり・スキルあり',
      areas: ['forest', 'cave', 'ruins'],
    })
    expect(out).toContain('【エリア2（海辺の洞窟）】')
    expect(out).toContain('【エリア3（砂漠の遺跡）】')
    expect(out).toContain('ﾎﾞｽ着Lv')
  }, 60_000)

  it('途中から遊ぶ とっておき（sim-cache.ts）を使っても、森から遊んだときと同じ出力になる', () => {
    const options = {
      base: productionContent(),
      balance: BALANCE,
      questions: 'synthetic' as const,
      runs: 2,
      seed: 1,
      maxQuestions: 300,
      only: '中学年・のんびり',
      areas: ['cave' as const],
    }
    const fresh = runSim(options)
    const arrivals = memoryArrivalCache()
    // 1回目は森から遊んで とっておき、2回目は洞窟から遊ぶ
    expect(runSim({ ...options, arrivals })).toBe(fresh)
    expect(runSim({ ...options, arrivals })).toBe(fresh)
  }, 120_000)
})

describe('シナリオ', () => {
  it('本番のエリアを順番にすべて測り、ランク3以降は平均224問を目安にする', () => {
    const areas = [...productionContent().areas].sort((a, b) => a.order - b.order)
    expect(SIM_AREA_IDS).toEqual(areas.map((area) => area.id))
    for (const area of [
      'library',
      'volcano',
      'seatemple',
      'toyland',
      'skytemple',
      'ice',
      'darkforest',
      'castle',
    ]) {
      expect(TARGETS.find((t) => t.area === area && t.metric === 'questionsMean')).toMatchObject({
        player: 'mid',
        difficulty: 'relaxed',
        max: 224,
      })
    }
  })

  it('判定のシナリオは、2つの組 × 想定3 × 難易度3 × いそ の スキル（あり・いやしだけ・なし）。顔ぶれは first', () => {
    const judge = scenarios('synthetic').filter((s) => s.group === 'judge')
    expect(judge).toHaveLength(2 * 3 * 3 * 3)
    expect(judge.every((s) => s.party === undefined)).toBe(true)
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
        yobinaoshi: 0,
        mamorinotate: 0,
        betsunomichi: 0,
        attakasupu: 0,
        saabisu: 0,
        koutai: 0,
        erabiboshi: 0,
        mitooshi: 0,
        wakeai: 0,
        shionoaizu: 0,
      },
      zakoBattleQuestions: [3, 5],
      questionsByStage: [10],
      shieldBlocks: 0,
      missionsByStage: [[true, false, false]],
      skills: { used: 0, lost: 0, total: 0 },
      chosenStars: [0, 0, 0, 0, 0],
      bossWinQuestions: null,
      tutorial: { weaknessHit: true, losses: 0 },
      stars: { drawnSum: 0, shownSum: 0, mismatches: 0, count: 0 },
      weaknessOffered: { turns: 0, offered: 0 },
      capped: false,
      whistleBlows: 0,
      boosts: {
        oonigiwai: { uses: 0, bonus: 0 },
        harvest: { uses: 0, bonus: 0 },
        starUp: { uses: 0, bonus: 0 },
      },
      training: { runs: 0, questions: 0, losses: 0 },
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
          stats: stats(
            scenario.player === 'mid' ? 0.6 : 0.99,
            scenario.player === 'low' ? 0.25 : 0,
          ),
        })),
    )
    const first = judged.find(
      (j) => j.target.metric === 'bossFirstTryWin' && j.target.player === 'mid',
    )
    const adult = judged.find(
      (j) => j.target.player === 'adult' && j.target.metric === 'bossLoss3Plus',
    )
    const lowBoss = judged.find(
      (j) => j.target.player === 'low' && j.target.metric === 'bossLoss3Plus',
    )
    expect(first?.pass).toBe(true)
    // 大人・ちょうせん は、3回以上負ける割合だけを見る（M19 の D13）
    expect(adult?.pass).toBe(true)
    expect(lowBoss?.pass).toBe(false)
  })
})

describe('目安 Lv（pnpm sim --guide。M25 の D6）', () => {
  it('中央値は下の真ん中（整数のまま）。空なら null', () => {
    expect(lowerMedian([3, 1, 2])).toBe(2)
    expect(lowerMedian([4, 1, 3, 2])).toBe(2)
    expect(lowerMedian([])).toBeNull()
  })

  it('奥ほど下がらないように、手前の値にそろえる（null は飛ばす）', () => {
    expect(nonDecreasing([1, 3, 2, null, 4])).toEqual({
      values: [1, 3, 3, null, 4],
      raised: [false, false, true, false, false],
    })
  })

  it('森だけ1回：ステージごとに3つの難易度の値を、areas.json に貼れる JSON で出す', () => {
    const out = runGuide({
      base: productionContent(),
      balance: BALANCE,
      runs: 1,
      seed: 1,
      maxQuestions: 500,
      areas: ['forest'],
    })
    const start = out.indexOf('{\n')
    const end = out.indexOf('\n}\n', start)
    const json: unknown = JSON.parse(out.slice(start, end + 2))
    if (typeof json !== 'object' || json === null || !('forest' in json))
      throw new Error('JSON がない')
    const forest = json.forest
    if (!Array.isArray(forest)) throw new Error('森の値がない')
    expect(forest).toHaveLength(productionContent().areas[0]?.stages.length ?? 0)
    for (const g of forest) {
      expect(Object.keys(g).sort()).toEqual(['challenge', 'normal', 'relaxed'])
    }
    expect(out).toContain('おおにぎわい')
  })
})
