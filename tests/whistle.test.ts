// 呼び笛（M20 の D3・D4・D7）と ほしのかけら（D2）、仲よし★（D4）、レアの経験値（D5）。
// 本番のコンテンツで確かめる（森にレアがいるため）

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { at } from '../src/game/array.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { defeatExp, duplicateExp } from '../src/game/growth.ts'
import { bondOf, companionInfo } from '../src/game/party.ts'
import { levelFromExp } from '../src/game/progression.ts'
import { nextFloat, seedRng } from '../src/game/random.ts'
import { isStageClearScene, stagePartyIds, watchingId } from '../src/game/stages.ts'
import {
  firstWhistleReady,
  rollWhistle,
  whistleBlock,
  whistleCandidates,
  whistleOdds,
} from '../src/game/whistle.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import {
  act,
  answerRight,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  fresh,
  runOf,
  toStageClear,
  tryAct,
  veteran,
} from './fixtures/play.ts'

const ctx = (() => {
  const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()
const forest = (() => {
  const a = ctx.index.areaById.get('forest')
  if (a === undefined) throw new Error('森がない')
  return a
})()
const RARE = forest.rareMonsterId ?? ''
const COST: number = BALANCE.whistle.cost

/** 森の子を倒したことにし、笛をもらい、かけらを持たせたプレイヤー */
function ready(
  defeated: readonly string[],
  shards: number = COST,
  extra: Partial<Save['progress']> = {},
): Save {
  const base = veteran(0)
  const bestiary = Object.fromEntries(
    defeated.map((id) => [id, { status: 'met' as const, defeated: 1, favoriteKnown: false }]),
  )
  return deepFreeze({
    ...base,
    bestiary: { ...base.bestiary, ...bestiary },
    progress: {
      ...base.progress,
      shards,
      whistle: { given: true, pity: {} },
      reachedStage: { forest: 1 },
      ...extra,
    },
  })
}

const blow = (save: Save, seed = 1) =>
  tryAct(save, { type: 'blowWhistle', areaId: 'forest', seed }, ctx)
const lastWhistle = (save: Save) => {
  const e = save.events.findLast((x) => x.type === 'whistleBlown')
  if (e === undefined || e.type !== 'whistleBlown') throw new Error('whistleBlown がない')
  return e
}

describe('笛の候補と、吹けない理由（D3）', () => {
  it('候補は、そのエリアで倒したザコ・レアだけ（ぬしは入らない）', () => {
    const save = ready(['mokomoko-forest', RARE, forest.bossId])
    expect(whistleCandidates(save, forest, ctx).sort()).toEqual(['mokomoko-forest', RARE].sort())
  })

  it('笛をもらっていない・候補がいない・かけらが足りない', () => {
    expect(whistleBlock(veteran(0), forest, ctx)).toBe('notGiven')
    expect(whistleBlock(ready([]), forest, ctx)).toBe('noCandidate')
    expect(whistleBlock(ready(['mokomoko-forest'], COST - 1), forest, ctx)).toBe('shards')
    expect(whistleBlock(ready(['mokomoko-forest']), forest, ctx)).toBeNull()
    const inRun = enter(ready(['mokomoko-forest']), ctx)
    expect(whistleBlock(inRun, forest, ctx)).toBeNull()
  })

  it('吹けないときは step が何もしない（同じ save）', () => {
    for (const save of [veteran(0), ready([]), ready(['mokomoko-forest'], COST - 1)]) {
      expect(blow(save)).toBe(save)
    }
    const inRun = enter(ready(['mokomoko-forest'], COST - 1), ctx)
    expect(blow(inRun)).toBe(inRun)
  })
})

describe('呼び笛の確率と抽選', () => {
  const other = 'mokomoko-forest'

  it.each([
    [0, 1],
    [1, 0.65],
    [2, 0.55],
    [3, 0.5],
    [4, 0.15],
    [20, 0.15],
  ])('来た回数が %i 回の通常の子とレアにそれぞれ同じ倍率を掛ける', (visits, weight) => {
    for (const id of [FIRST_COMPANION, RARE]) {
      const save = ready([other, id], COST, {
        companions: visits ? [{ id, exp: 0, visits }] : [],
      })
      const odds = whistleOdds(save, forest, ctx)
      const adjusted = id === RARE ? weight : 2 * weight
      expect(odds.find((o) => o.id === id)?.probability).toBeCloseTo(adjusted / (2 + adjusted), 12)
      expect(odds.find((o) => o.id === other)?.probability).toBeCloseTo(2 / (2 + adjusted), 12)
    }
  })

  it.each([
    [0, 1.4 / 5],
    [1, 1 / 5],
  ])('レアが %i 回のときの上限はぬしを除いて計算し、残りを通常の重みで分ける', (visits, cap) => {
    const save = ready([FIRST_COMPANION, other, RARE], COST, {
      clearedAreaIds: ['forest'],
      companions: [
        { id: FIRST_COMPANION, exp: 0, visits: 3 },
        { id: other, exp: 0, visits: 4 },
        ...(visits ? [{ id: RARE, exp: 0, visits }] : []),
      ],
    })
    const odds = whistleOdds(save, forest, ctx)
    const chance = (id: string) => odds.find((o) => o.id === id)?.probability
    expect(chance(forest.bossId)).toBe(0.03)
    expect(chance(RARE)).toBeCloseTo(0.97 * cap, 12)
    const first = ((1 - cap) * 0.5) / (0.5 + 0.15)
    expect(chance(FIRST_COMPANION)).toBeCloseTo(0.97 * first, 12)
    expect(chance(other)).toBeCloseTo(0.97 * (1 - cap - first), 12)
    // ぬしを先に引き、外れたら次の乱数で表示と同じ比率から選ぶ。
    for (let seed = 1; seed <= 100; seed++) {
      const [boss, next] = nextFloat(seedRng(seed))
      const [roll, end] = nextFloat(next)
      const id = roll < first ? FIRST_COMPANION : roll < 1 - cap ? other : RARE
      expect(rollWhistle(seedRng(seed), save, forest, ctx, false)).toMatchObject(
        boss < 0.03 ? { id: forest.bossId, rng: next } : { id, rng: end },
      )
    }
  })

  it('候補なしなら空、レアしかいなければぬし以外の確率をすべてレアに割り当てる', () => {
    const cleared = { clearedAreaIds: ['forest'] }
    expect(whistleOdds(ready([], COST, cleared), forest, ctx)).toEqual([])
    expect(whistleOdds(ready([RARE], COST, cleared), forest, ctx)).toEqual([
      { id: forest.bossId, kind: 'boss', probability: 0.03 },
      { id: RARE, kind: 'rare', probability: 0.97 },
    ])
  })

  it('10回外した後は乱数を使わずぬしだけ。初回無料の笛なら天井もぬしも対象外', () => {
    const save = ready([FIRST_COMPANION, RARE], COST, {
      clearedAreaIds: ['forest'],
      whistle: { given: true, pity: { forest: 10 } },
    })
    expect(whistleOdds(save, forest, ctx)).toEqual([
      { id: forest.bossId, kind: 'boss', probability: 1 },
    ])
    expect(rollWhistle(7, save, forest, ctx, false)).toEqual({
      id: forest.bossId,
      kind: 'boss',
      rng: 7,
    })
    expect(rollWhistle(7, save, forest, ctx, true)?.id).toBe(RARE)
  })
})

describe('続きからを残した呼び笛', () => {
  it.each(['forest', 'cave'])(
    '森で問題を開き、%sで呼んだ子は空きがあっても控え。保存して同じ問題に答えられる',
    (areaId) => {
      const id = ctx.index.areaById
        .get(areaId)
        ?.stages[0]?.monsterIds.find((x) => x !== FIRST_COMPANION)
      if (!id) throw new Error('候補なし')
      const paused = choose(enter(ready([id]), ctx), ctx)
      const next = act(paused, { type: 'blowWhistle', areaId, seed: 7 }, ctx)
      expect(next.progress.shards).toBe(0)
      expect(next.progress.party).toEqual(paused.progress.party)
      expect(lastWhistle(next)).toMatchObject({ isNew: true, companionId: id })
      expect(runOf(next).members).toEqual(runOf(paused).members)
      expect(runOf(next).battle).toEqual(runOf(paused).battle)
      expect(runOf(next).rngState).toEqual(runOf(paused).rngState)
      expect(runOf(next).startExp.find((m) => m.id === id)?.exp).toBe(
        next.progress.companions.find((m) => m.id === id)?.exp,
      )
      const restored = decodeSave(JSON.parse(JSON.stringify(next)), ctx)
      expect(restored).toEqual({ ok: true, save: next, repairs: [] })
      if (restored.ok)
        expect(answerRight(restored.save, ctx).events.some((e) => e.type === 'answered')).toBe(true)
    },
  )
  it('続けて呼んでも途中の記録は残り、HPを回復せず、笛で育った分を戦闘に計上しない', () => {
    const id = FIRST_COMPANION
    const base = enter(ready([id], COST * 2), ctx)
    const before = {
      ...base,
      run: { ...runOf(base), members: runOf(base).members.map((m) => ({ ...m, hp: 1 })) },
    }
    const next = blow(blow(before))
    expect(next.progress.shards).toBe(0)
    expect(next.events.filter((e) => e.type === 'whistleBlown')).toHaveLength(2)
    expect(next.events.slice(0, -2)).toEqual(before.events)
    expect(next.progress.companions[0]?.visits).toBe(3)
    expect(next.progress.companions[0]?.exp).toBeGreaterThan(0)
    expect(runOf(next).members[0]?.hp).toBe(1)
    expect(runOf(next).startExp[0]?.exp).toBe(next.progress.companions[0]?.exp)
    expect(decodeSave(next, ctx)).toEqual({ ok: true, save: next, repairs: [] })
  })
})

describe('笛を吹く（D3）', () => {
  it('かけらを引き、新しい子は入口の Lv（森は Lv1）・来た回数1で仲間に入り、顔ぶれに空きがあれば入る', () => {
    const save = ready(['mokomoko-forest'], COST + 5)
    const next = blow(save)
    expect(next.progress.shards).toBe(5)
    expect(next.progress.companions).toContainEqual({ id: 'mokomoko-forest', exp: 0, visits: 1 })
    expect(next.progress.party).toEqual([FIRST_COMPANION, 'mokomoko-forest'])
    expect(lastWhistle(next)).toMatchObject({ isNew: true, kind: 'zako', first: false })
  })

  it('洞窟で吹くと、新しい子は洞窟の入口の Lv（6）で来る', () => {
    const cave = ctx.index.areaById.get('cave')
    const zako = cave?.stages[0]?.monsterIds[0]
    if (zako === undefined) throw new Error('洞窟のザコがない')
    const next = tryAct(ready([zako]), { type: 'blowWhistle', areaId: 'cave', seed: 1 }, ctx)
    const e = lastWhistle(next)
    expect(e).toMatchObject({ isNew: true, levelFrom: 6, levelTo: 6 })
    const joined = next.progress.companions.find((c) => c.id === e.companionId)
    expect(joined?.exp).toBe(BALANCE.expTable[5])
  })

  it('顔ぶれが3匹なら、来た子は顔ぶれに入らない', () => {
    const save = ready(['mokomoko-forest'], COST, {
      companions: ['a', 'b', 'c'].map((s, i) => ({
        id: ['kinokon-forest', 'hanapyon-forest', 'piyokoro-forest'][i] ?? s,
        exp: 0,
        visits: 1,
      })),
      party: ['kinokon-forest', 'hanapyon-forest', 'piyokoro-forest'],
    })
    const next = blow(save)
    expect(next.progress.party).toEqual(save.progress.party)
  })

  it('まだ仲間でない子がいても、すでに仲間の子も来ることがある', () => {
    const save = ready(['mokomoko-forest', FIRST_COMPANION])
    const ids = new Set<string>()
    for (let seed = 1; seed <= 60; seed++) ids.add(lastWhistle(blow(save, seed)).companionId)
    expect(ids).toEqual(new Set(['mokomoko-forest', FIRST_COMPANION]))
  })

  it('レアは ザコより来にくい（重み）', () => {
    const save = ready(['mokomoko-forest', RARE])
    let rare = 0
    const n = 2000
    for (let seed = 1; seed <= n; seed++)
      if (lastWhistle(blow(save, seed)).companionId === RARE) rare++
    const { zakoWeight, rareWeight } = BALANCE.whistle
    expect(rare / n).toBeCloseTo(rareWeight / (zakoWeight + rareWeight), 1)
  })

  it('ぬしは、ぬしに勝った後だけ。来ないまま10回 → 11回目は必ず。来たら天井は 0', () => {
    const before = ready(['mokomoko-forest'], COST, {
      whistle: { given: true, pity: { forest: 99 } },
    })
    // ぬしに勝つ前は、天井が大きくても来ない・数えない
    const notYet = blow(before)
    expect(lastWhistle(notYet).kind).not.toBe('boss')
    expect(notYet.progress.whistle.pity.forest).toBe(99)
    const cleared = (pity: number) =>
      ready(['mokomoko-forest'], COST, {
        clearedAreaIds: ['forest'],
        whistle: { given: true, pity: { forest: pity } },
      })
    // 10回 来なかった後（pity 10）は必ず ぬし。天井は 0 に
    const sure = blow(cleared(BALANCE.whistle.pityLimit))
    expect(lastWhistle(sure)).toMatchObject({ kind: 'boss', companionId: forest.bossId })
    expect(sure.progress.whistle.pity.forest).toBe(0)
    // ぬしは次のエリアの入口の Lv（森のぬしは洞窟の入口の Lv）で来る（実装レビューの必須、いその決定）
    expect(lastWhistle(sure).levelTo).toBe(BALANCE.whistle.joinLevels[1])
    // 9回の後（10回目）は確率。来なければ ＋1
    let counted = false
    for (let seed = 1; seed < 50 && !counted; seed++) {
      const next = blow(cleared(BALANCE.whistle.pityLimit - 1), seed)
      if (lastWhistle(next).kind !== 'boss') {
        expect(next.progress.whistle.pity.forest).toBe(BALANCE.whistle.pityLimit)
        counted = true
      }
    }
    expect(counted).toBe(true)
  })

  it('ぬしの確率は約3%（天井の前）', () => {
    const save = ready(['mokomoko-forest'], COST, { clearedAreaIds: ['forest'] })
    let boss = 0
    const n = 4000
    for (let seed = 1; seed <= n; seed++) {
      if (rollWhistle(seedRng(seed), save, forest, ctx, false)?.kind === 'boss') boss++
    }
    expect(boss / n).toBeCloseTo(BALANCE.whistle.bossChance, 1)
  })
})

describe('笛で来る子と今の顔ぶれの平均 Lv', () => {
  const expAt = (level: number) => at(BALANCE.expTable, level - 1)
  const party = [FIRST_COMPANION, 'hanapyon-forest']
  const companions = [
    { id: FIRST_COMPANION, exp: expAt(8), visits: 1 },
    { id: 'hanapyon-forest', exp: expAt(13) + 1, visits: 1 },
    { id: 'piyokoro-forest', exp: 0, visits: 3 },
  ]

  it('顔ぶれが空なら控えの Lv によらず入口の Lv で来る', () => {
    const next = blow(ready(['mokomoko-forest'], COST, { party: [], companions }))
    expect(lastWhistle(next)).toMatchObject({ isNew: true, levelFrom: 1, levelTo: 1 })
  })

  it.each(['mokomoko-forest', RARE])(
    '新しい子（%s）は控えを除いた Lv8 と Lv13 の平均を切り捨てて Lv10 で来る',
    (id) => {
      const next = blow(ready([id], COST, { party, companions }))
      expect(next.progress.companions).toContainEqual({ id, exp: expAt(10), visits: 1 })
      expect(lastWhistle(next)).toMatchObject({ isNew: true, levelFrom: 10, levelTo: 10 })
    },
  )

  it('ぬしも次のエリアの入口より平均 Lv が高ければ平均で来る', () => {
    const save = ready(['mokomoko-forest'], COST, {
      party,
      companions,
      clearedAreaIds: ['forest'],
      whistle: { given: true, pity: { forest: BALANCE.whistle.pityLimit } },
    })
    expect(lastWhistle(blow(save))).toMatchObject({ kind: 'boss', levelFrom: 10, levelTo: 10 })
  })

  it('控えの子がダブると平均 Lv まで上げてから経験値を足し、仲よし★も上がる', () => {
    const id = 'piyokoro-forest'
    const next = blow(ready([id], COST, { party, companions }))
    const exp = expAt(10) + duplicateExp(forest, ctx)
    expect(next.progress.companions).toContainEqual({ id, exp, visits: 4 })
    expect(next.progress.party).toEqual(party)
    expect(lastWhistle(next)).toMatchObject({
      isNew: false,
      expGained: duplicateExp(forest, ctx),
      levelFrom: 1,
      levelTo: levelFromExp(exp, BALANCE),
      bondFrom: 2,
      bondTo: 3,
    })
  })

  it('平均 Lv より育った子は次の Lv までの経験値も残して加算する', () => {
    const id = 'hanapyon-forest'
    const save = ready([id], COST, { party, companions })
    expect(blow(save).progress.companions).toContainEqual({
      id,
      exp: expAt(13) + 1 + duplicateExp(forest, ctx),
      visits: 2,
    })
  })

  it('平均に合わせて上限に達したら経験値の代わりにかけらをもらい、★3 の分も足す', () => {
    const top = BALANCE.expTable.length
    const id = 'mokomoko-forest'
    const visits = BALANCE.bond.star3Visits
    const save = ready([id], COST, {
      companions: [
        { id: FIRST_COMPANION, exp: expAt(top), visits: 1 },
        { id, exp: 0, visits },
      ],
    })
    const next = blow(save)
    const shards = BALANCE.growth.maxLevelDuplicateShards + BALANCE.bond.star3DuplicateShards
    expect(next.progress.companions).toContainEqual({ id, exp: expAt(top), visits: visits + 1 })
    expect(next.progress.shards).toBe(shards)
    expect(lastWhistle(next)).toMatchObject({
      levelFrom: 1,
      levelTo: top,
      expGained: 0,
      shardsGained: shards,
    })
  })
})

describe('ダブりと仲よし★（D4）', () => {
  const dup = (visits: number, exp = 0) =>
    ready([FIRST_COMPANION], COST, {
      companions: [{ id: FIRST_COMPANION, exp, visits }],
      party: [FIRST_COMPANION],
    })

  it('ダブりは その子に経験値（エリアのザコの平均 × duplicateBattles）と、来た回数 ＋1', () => {
    const next = blow(dup(1))
    const c = next.progress.companions[0]
    expect(c).toEqual({ id: FIRST_COMPANION, exp: duplicateExp(forest, ctx), visits: 2 })
    expect(lastWhistle(next)).toMatchObject({ isNew: false, bondFrom: 1, bondTo: 2 })
    expect(duplicateExp(forest, ctx)).toBeGreaterThan(0)
  })

  it('★3 の後のダブりは かけら ＋10。レベルの上限の子は経験値の代わりに かけら', () => {
    const star3 = blow(dup(BALANCE.bond.star3Visits))
    expect(star3.progress.shards).toBe(BALANCE.bond.star3DuplicateShards)
    const top = BALANCE.expTable.at(-1) ?? 0
    const max = blow(dup(1, top))
    expect(max.progress.companions[0]?.exp).toBe(top)
    expect(max.progress.shards).toBe(BALANCE.growth.maxLevelDuplicateShards)
    expect(lastWhistle(max).expGained).toBe(0)
  })

  it('★は来た回数から（2回目で★2、4回目で★3）', () => {
    expect([1, 2, 3, 4, 9].map((v) => bondOf(v, BALANCE))).toEqual([1, 2, 2, 3, 3])
  })

  it('★2：クールタイム −1（下限 2）。とくいよび は最大HP。★3：最大HP ＋10%', () => {
    const at = (id: string, visits: number) => {
      const save = ready([], 0, { companions: [{ id, exp: 0, visits }], party: [id] })
      const info = companionInfo(save, id, ctx)
      if (info === null) throw new Error(id)
      return info
    }
    const doubleId = ctx.content.monsters.find((m) => m.skill === 'double')?.id ?? ''
    const one = at(doubleId, 1)
    const two = at(doubleId, 2)
    const three = at(doubleId, 4)
    expect(two.cooldown).toBe(Math.max(BALANCE.bond.cooldownMin, one.cooldown - 1))
    expect(two.maxHp).toBe(one.maxHp)
    expect(three.maxHp).toBe(Math.ceil(one.maxHp * (1 + BALANCE.bond.maxHpRate)))
    const callId = ctx.content.monsters.find((m) => m.skill === 'favoriteCall')?.id ?? ''
    expect(at(callId, 2).cooldown).toBe(at(callId, 1).cooldown)
    expect(at(callId, 2).maxHp).toBeGreaterThan(at(callId, 1).maxHp)
  })
})

describe('1回目の笛（D7・P6）', () => {
  it('森のステージ1のクリアの前は出ない。クリアの場面で出て、まだ仲間でない子が来る。かけらは使わない', () => {
    const start = veteran(0)
    expect(firstWhistleReady(start, ctx)).toBe(false)
    const clear = toStageClear(enter(start, ctx, 2), ctx)
    expect(isStageClearScene(clear, forest)).toBe(true)
    expect(firstWhistleReady(clear, ctx)).toBe(true)
    const next = act(clear, { type: 'firstWhistle', seed: 7 }, ctx)
    const e = lastWhistle(next)
    expect(e).toMatchObject({ first: true, isNew: true })
    expect(e.companionId).not.toBe(FIRST_COMPANION)
    expect(next.progress.shards).toBe(clear.progress.shards)
    expect(next.progress.whistle.given).toBe(true)
    // 二度は吹けない
    expect(tryAct(next, { type: 'firstWhistle', seed: 8 }, ctx)).toBe(next)
    // ［つぎの ステージへ］で、来た子と一緒に次のステージへ
    const stage2 = act(next, { type: 'nextStage' }, ctx)
    expect(runOf(stage2).members.map((m) => m.id)).toContain(e.companionId)
  })

  it('run がないときも（地図・ステージ一覧から）。戦闘の途中では出ない', () => {
    const base = veteran(0)
    const cleared = {
      ...base,
      bestiary: {
        ...base.bestiary,
        'mokomoko-forest': { status: 'met' as const, defeated: 1, favoriteKnown: false },
      },
      progress: { ...base.progress, reachedStage: { forest: 1 } },
    }
    expect(firstWhistleReady(cleared, ctx)).toBe(true)
    expect(firstWhistleReady(choose(enter(cleared, ctx), ctx), ctx)).toBe(false)
    // 来る子（まだ仲間でない、倒した子）がいなければ出さない（閉じられない窓が出続けないように）
    expect(firstWhistleReady({ ...cleared, bestiary: base.bestiary }, ctx)).toBe(false)
  })

  it('知恵比べの前は出ない', () => {
    expect(firstWhistleReady(fresh(), ctx)).toBe(false)
  })
})

describe('ほしのかけら（D2）とレアの経験値（D5）', () => {
  it('正解で ＋1。この戦闘の かけらは battle.shardsGained に数え、次の戦闘の頭で 0', () => {
    let save = choose(enter(veteran(0), ctx), ctx)
    expect(battleOf(save).shardsGained).toBe(0)
    const current = battleOf(save).current
    if (current === null) throw new Error('問題がない')
    save = act(save, { type: 'answer', choice: current.question.correct }, ctx)
    expect(save.progress.shards).toBe(BALANCE.whistle.shardsPerCorrect)
    expect(battleOf(save).shardsGained).toBe(BALANCE.whistle.shardsPerCorrect)
    // このステージで もらった数（クリア・負けの画面に出す）にも入る（実装レビューの必須）
    expect(runOf(save).stageShards).toBe(BALANCE.whistle.shardsPerCorrect)
  })

  it('レアの経験値はザコの約5倍（コンテンツの exp × rareExpMultiplier）', () => {
    const rare = ctx.index.monsterById.get(RARE)
    if (rare === undefined) throw new Error('レアがない')
    const zakoAvg =
      forest.stages
        .flatMap((s) => s.monsterIds)
        .reduce((s, id) => s + (ctx.index.monsterById.get(id)?.exp ?? 0), 0) /
      forest.stages.flatMap((s) => s.monsterIds).length
    const ratio = defeatExp(rare, forest, BALANCE) / zakoAvg
    expect(ratio).toBeGreaterThan(4)
    expect(ratio).toBeLessThan(6)
  })

  it('経験値の上限は Lv60', () => {
    expect(levelFromExp(Number.MAX_SAFE_INTEGER, BALANCE)).toBe(60)
  })
})

describe('ぬしのステージに、その ぬし本人を連れていかない（story.md 14.3 の T1）', () => {
  it('ぬしのステージだけ外す。外して空になるなら、ほかの仲間を1匹', () => {
    const last = forest.stages.length - 1
    const boss = forest.bossId
    expect(watchingId(forest, last)).toBe(boss)
    expect(watchingId(forest, 0)).toBeNull()
    expect(stagePartyIds([boss, FIRST_COMPANION], [FIRST_COMPANION, boss], forest, last)).toEqual([
      FIRST_COMPANION,
    ])
    expect(stagePartyIds([boss], [FIRST_COMPANION, boss], forest, last)).toEqual([FIRST_COMPANION])
    expect(stagePartyIds([boss], [FIRST_COMPANION, boss], forest, 0)).toEqual([boss])
  })
})
