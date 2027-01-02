// 修行（M21 の D1〜D3・完了条件1〜8）。本番のコンテンツで確かめる（修行の子がいるため）

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { SaveSchema } from '../src/data/saveSchema.ts'
import type { Area } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { levelFromExp } from '../src/game/progression.ts'
import { seedRng } from '../src/game/random.ts'
import { repairSave } from '../src/game/repair.ts'
import { bestiarySummary, isWeaknessKnown, runLossAdvice } from '../src/game/save.ts'
import { areaTrainingIds, areaZakoIds, isTrainingClearScene } from '../src/game/stages.ts'
import { pickTrainingIds, trainingBlock, trainingWeights } from '../src/game/training.ts'
import { whistleCandidates } from '../src/game/whistle.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import {
  act,
  battleOf,
  enter,
  FIRST_COMPANION,
  fightUntilEnd,
  runOf,
  toBossGate,
  toStageClear,
  tryAct,
  veteran,
} from './fixtures/play.ts'

const ctx = (() => {
  const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()
const areaOf = (id: string): Area => {
  const a = ctx.index.areaById.get(id)
  if (a === undefined) throw new Error(`${id} がない`)
  return a
}
const forest = areaOf('forest')
const PARTY = [FIRST_COMPANION, 'mokomoko-forest', 'piyokoro-forest']

/** 森の ぬしに勝ち、金の はねを持ったプレイヤー */
function ready(feathers = 2, extra: Partial<Save['progress']> = {}): Save {
  const base = veteran(300, PARTY)
  return deepFreeze({
    ...base,
    progress: { ...base.progress, clearedAreaIds: ['forest'], feathers, ...extra },
  })
}
const start = (save: Save, seed = 1, party: readonly string[] = PARTY, areaId = 'forest') =>
  tryAct(save, { type: 'startTraining', areaId, seed, party }, ctx)
/** 修行を始めて、1匹目の知恵比べまで */
const begin = (save: Save, seed = 1, party: readonly string[] = PARTY, areaId = 'forest') =>
  act(start(save, seed, party, areaId), { type: 'advance' }, ctx)

/** 修行クリアまで、いつも正解で進める */
function toEnd(save: Save): Save {
  let s = save
  for (let i = 0; i < 10; i++) {
    s = fightUntilEnd(s, ctx, true)
    if (isTrainingClearScene(s)) return s
    s = act(act(s, { type: 'next' }, ctx), { type: 'advance' }, ctx)
  }
  throw new Error('修行クリアに着きません')
}

describe('金の はね（D4）', () => {
  it('ボスのいないステージのクリアで1まい。遊び直しでも もらえる', () => {
    const first = toStageClear(enter(veteran(300, PARTY), ctx), ctx)
    expect(first.progress.feathers).toBe(1)
    expect(first.events).toContainEqual({ type: 'featherGained', amount: 1 })
    const again = toStageClear(enter(act(first, { type: 'exit' }, ctx), ctx, 2), ctx)
    expect(again.progress.feathers).toBe(2)
  })

  it('ぬしに勝っても1まい（森を1周で、ステージの数だけ）', () => {
    const gate = toBossGate(veteran(300, PARTY), ctx)
    const won = fightUntilEnd(act(gate, { type: 'advance' }, ctx), ctx, true)
    expect(won.events.some((e) => e.type === 'areaCleared')).toBe(true)
    expect(won.progress.feathers).toBe(forest.stages.length)
  })
})

describe('修行を始める（D2）', () => {
  it('始められない理由', () => {
    expect(trainingBlock(ready(), forest, ctx)).toBeNull()
    expect(trainingBlock(ready(2, { clearedAreaIds: [] }), forest, ctx)).toBe('boss')
    expect(trainingBlock(ready(0), forest, ctx)).toBe('feathers')
    expect(trainingBlock(enter(ready(), ctx), forest, ctx)).toBe('run')
    const { trainingMonsterIds: _, ...bare } = forest
    expect(trainingBlock(ready(), bare, ctx)).toBe('none')
  })

  it('始められないときは step が何もしない（同じ save）', () => {
    const inRun = enter(ready(), ctx)
    for (const save of [ready(0), ready(2, { clearedAreaIds: [] }), inRun]) {
      expect(start(save)).toBe(save)
    }
    const save = ready()
    expect(start(save, 1, [])).toBe(save)
    expect(start(save, 1, ['nobody'])).toBe(save)
    expect(start(save, Number.NaN)).toBe(save)
    expect(start(save, 1, PARTY, 'nowhere')).toBe(save)
  })

  it('金の はねを1まい引き、相手3匹の run を作る。いつもの顔ぶれは変えない', () => {
    const save = ready(2)
    const next = start(save, 1, ['piyokoro-forest'])
    expect(next.progress.feathers).toBe(1)
    expect(next.progress.party).toEqual(PARTY)
    const run = runOf(next)
    expect(run).toMatchObject({ mode: 'training', defeatedCount: 0, battle: null })
    expect(run.members.map((m) => m.id)).toEqual(['piyokoro-forest'])
    expect(run.zakoIds).toHaveLength(BALANCE.training.battles)
    expect(SaveSchema.safeParse(next).success).toBe(true)
    // 二重に始められない
    expect(start(next)).toBe(next)
  })
})

describe('相手の並び（D3）', () => {
  it('段の出方が表のとおり（±1.5pt）。同じ seed なら同じ相手。レアは混ざらない', () => {
    for (const id of ['forest', 'ruins']) {
      const area = areaOf(id)
      const ids = areaTrainingIds(area)
      const counts = [0, 0, 0]
      let rng = seedRng(7)
      const rounds = 10000
      for (let i = 0; i < rounds; i++) {
        const [picked, next] = pickTrainingIds(rng, area, ctx)
        rng = next
        for (const p of picked) counts[ids.indexOf(p)] = (counts[ids.indexOf(p)] ?? 0) + 1
      }
      const total = rounds * BALANCE.training.battles
      trainingWeights(area, ctx).forEach((w, form) => {
        expect(Math.abs(((counts[form] ?? 0) / total) * 100 - w)).toBeLessThan(1.5)
      })
    }
    expect(pickTrainingIds(seedRng(3), forest, ctx)).toEqual(
      pickTrainingIds(seedRng(3), forest, ctx),
    )
  })

  it('表より先のエリアは、最後の行', () => {
    const only = {
      ...ctx,
      balance: { ...BALANCE, training: { ...BALANCE.training, formWeights: [[0, 0, 1]] as const } },
    }
    expect(trainingWeights(areaOf('ruins'), only)).toEqual([0, 0, 1])
  })
})

describe('修行の中身（D2）', () => {
  it('クリアしても、王冠・記録・たどり着いたステージ・クリアの数・いつもの顔ぶれ・はね は変わらない', () => {
    const save = ready(2)
    const end = toEnd(begin(save))
    expect(end.events).toContainEqual({ type: 'trainingCleared', areaId: 'forest' })
    expect(end.events.some((e) => e.type === 'stageCleared' || e.type === 'featherGained')).toBe(
      false,
    )
    expect(end.records).toEqual(save.records)
    for (const key of ['reachedStage', 'clearedAreaIds', 'party', 'lossStreaks'] as const) {
      expect(end.progress[key]).toEqual(save.progress[key])
    }
    expect(end.progress.feathers).toBe(1)
    // 経験値：連れている子は全部、連れていない子は半分
    const exp = runOf(end).zakoIds.reduce(
      (sum, id) => sum + (ctx.index.monsterById.get(id)?.exp ?? 0),
      0,
    )
    for (const c of end.progress.companions) expect(c.exp).toBe(300 + exp)
  })

  it('連れていない子は、経験値の半分', () => {
    const end = toEnd(begin(ready(), 1, ['piyokoro-forest']))
    const exps = runOf(end).zakoIds.map((id) => ctx.index.monsterById.get(id)?.exp ?? 0)
    const out = end.progress.companions.find((c) => c.id === FIRST_COMPANION)
    expect(out?.exp).toBe(300 + exps.reduce((s, e) => s + Math.floor(e / 2), 0))
  })

  it('修行クリアで受け付けるのは exit だけ（next・nextStage は同じ参照）', () => {
    const end = toEnd(begin(ready()))
    for (const type of ['next', 'nextStage', 'advance', 'retryBoss', 'restartStage'] as const) {
      expect(tryAct(end, { type }, ctx)).toBe(end)
    }
    const out = act(end, { type: 'exit' }, ctx)
    expect(out.run).toBeNull()
    expect(start(out).run?.mode).toBe('training')
  })

  it('負けても、負けた相手から続く（はね・並び・倒した数はそのまま）。連敗に数えない', () => {
    const save = ready(2, { lossStreaks: { forest: { area: 2, boss: 0 } } })
    const normal: Save = { ...save, profile: { ...save.profile, difficulty: 'normal' } }
    let s = begin(normal)
    s = act(act(fightUntilEnd(s, ctx, true), { type: 'next' }, ctx), { type: 'advance' }, ctx)
    const lost = fightUntilEnd(s, ctx, false)
    expect(battleOf(lost).phase).toBe('lost')
    expect(lost.progress.lossStreaks).toEqual(normal.progress.lossStreaks)
    expect(runLossAdvice(lost, BALANCE)).toEqual({ suggestRelaxed: false, recommendRetry: false })
    expect(tryAct(lost, { type: 'retryBoss' }, ctx)).toBe(lost)
    const again = act(lost, { type: 'restartStage' }, ctx)
    expect(again.progress.feathers).toBe(1)
    expect(runOf(again)).toMatchObject({
      mode: 'training',
      zakoIds: runOf(lost).zakoIds,
      defeatedCount: 1,
    })
    for (const m of runOf(again).members) expect(m.hp).toBeGreaterThan(0)
    // 全部で勝てる相手は3匹まで
    expect(runOf(toEnd(act(again, { type: 'advance' }, ctx))).defeatedCount).toBe(3)
  })

  it('途中で保存して読み直しても、同じ相手で続く。壊れた修行は捨てる', () => {
    const s = begin(ready())
    const loaded = SaveSchema.parse(JSON.parse(JSON.stringify(s)))
    expect(repairSave(loaded, ctx).save).toEqual(s)
    const end = toEnd(s)
    expect(repairSave(end, ctx).save).toBe(end)
    const run = runOf(s)
    const broken: Save['run'][] = [
      { ...run, zakoIds: [], defeatedCount: 0 },
      { ...run, battle: null, defeatedCount: 3 },
      { ...run, defeatedCount: 4 },
      { ...run, zakoIds: ['mokomoko-forest', 'mokomoko-forest', 'mokomoko-forest'] },
    ]
    for (const b of broken) expect(repairSave({ ...s, run: b }, ctx).save.run).toBeNull()
  })
})

describe('修行の子（D1）', () => {
  it('図鑑の数・笛の候補・ザコに入らない', () => {
    const end = toEnd(begin(ready()))
    const ids = areaTrainingIds(forest)
    expect(ids.some((id) => (end.bestiary[id]?.defeated ?? 0) > 0)).toBe(true)
    const none = { ...end, bestiary: {} }
    expect(bestiarySummary(end, ctx.content).total).toBe(bestiarySummary(none, ctx.content).total)
    expect(bestiarySummary(end, ctx.content).met).toBe(0)
    for (const id of ids) {
      expect(whistleCandidates(end, forest, ctx)).not.toContain(id)
      expect(areaZakoIds(forest)).not.toContain(id)
    }
  })

  it('弱点の判明は、エリアをまたいで引き継ぐ（記録がもうある子にも）', () => {
    const known = { status: 'weaknessKnown' as const, defeated: 1, favoriteKnown: true }
    const met = { status: 'met' as const, defeated: 4, favoriteKnown: false }
    // 森で会う → 洞窟で弱点が分かる → 森に戻る
    const base = ready(5)
    const save: Save = {
      ...base,
      bestiary: {
        'training1-forest': met,
        'training2-forest': met,
        'training3-forest': met,
        'training1-cave': known,
        'training2-cave': known,
        'training3-cave': known,
      },
    }
    const s = begin(save)
    const id = battleOf(s).monsterId
    expect(isWeaknessKnown(s, id)).toBe(true)
    expect(s.bestiary[id]).toEqual({ status: 'weaknessKnown', defeated: 4, favoriteKnown: false })
    expect(s.events).toContainEqual(
      expect.objectContaining({ type: 'battleStart', weaknessKnown: true }),
    )
    // ふつうのザコは引き継がない
    expect(battleOf(enter(ready(), ctx)).monsterId).not.toMatch(/^training/)
  })

  it('追いつき：前のエリアの入口の Lv の子が、次のエリアの ぬしに着く Lv の8割まで、5回以内（D3）', () => {
    const mean = (id: string) => {
      const exps = areaTrainingIds(areaOf(id)).map((m) => ctx.index.monsterById.get(m)?.exp ?? 0)
      const w = trainingWeights(areaOf(id), ctx)
      const total = w.reduce((a, b) => a + b, 0)
      return (exps.reduce((s, e, i) => s + e * (w[i] ?? 0), 0) / total) * BALANCE.training.battles
    }
    const times = (id: string, from: number, to: number) => {
      const exp = (lv: number) => BALANCE.expTable[lv - 1] ?? 0
      expect(levelFromExp(exp(to), BALANCE)).toBe(to)
      return (exp(to) - exp(from)) / mean(id)
    }
    expect(times('forest', 1, 8)).toBeLessThanOrEqual(5)
    expect(times('cave', 6, 10)).toBeLessThanOrEqual(5)
  })
})
