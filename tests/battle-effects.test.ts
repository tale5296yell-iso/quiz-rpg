// 第13〜15章。仲間は本番のまま、敵の攻撃を一定にして答えの前後で見比べる。
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { BattleState, Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { at } from '../src/game/array.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { enemyIntent } from '../src/game/enemyIntent.ts'
import { companionInfo } from '../src/game/party.ts'
import { dangerMemberIds } from '../src/game/save.ts'
import { skillStatus } from '../src/game/skills.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  turn,
  veteran,
} from './fixtures/play.ts'

const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
if (!content) throw new Error('本番のコンテンツが読めません')
const ctx = createGameContext(
  {
    ...content,
    monsters: content.monsters.map((m) => ({
      ...m,
      hp: 999,
      attack: 7,
      sweep: true,
      charge: undefined,
    })),
  },
  { ...BALANCE, enemyDamageSpread: 0 },
)
const wind = 'amatsubasa-skytemple',
  ice = 'shizukazuno-ice',
  shadow = 'shizumori-darkforest'
const circle = 'kondoru-skytemple',
  cover = 'kumoryu-skytemple',
  endure = 'kinwashi-skytemple'
const cheer = 'tsunonaito-ice',
  double = 'gorotachi-skytemple'
function setup(ids: string[], evolved = false): Save {
  const base = veteran(evolved ? at(BALANCE.expTable, BALANCE.party.evolveLevel - 1) : 0, ids)
  const save = enter(base, ctx)
  const run = runOf(save)
  return { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 0 })) } }
}
function patch(save: Save, battle: Partial<BattleState>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...battle } } }
}
function hp(save: Save, hp: number): Save {
  const run = runOf(save)
  return { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp })) } }
}
function use(save: Save, companionId: string) {
  return act(save, { type: 'useSkill', companionId }, ctx)
}
function reload(save: Save) {
  const loaded = decodeSave(save, ctx)
  if (!loaded.ok) throw new Error(loaded.reason)
  expect(loaded.repairs).toEqual([])
  return loaded.save
}
function forecast(save: Save) {
  const battle = battleOf(save),
    monster = ctx.index.monsterById.get(battle.monsterId)
  if (!monster) throw new Error(battle.monsterId)
  return enemyIntent(runOf(save), battle, monster, ctx.balance, save, ctx)
}
function cooldowns(save: Save) {
  return runOf(save).members.map((m) => m.cooldown)
}
describe('ぬしの技', () => {
  it('追い風は発動した問から。短縮技の持ち主を除き、誤答では期間だけ消費', () => {
    const base = setup([wind, ice, cheer])
    const waiting = {
      ...base,
      run: {
        ...runOf(base),
        members: runOf(base).members.map((m) => ({ ...m, cooldown: m.id === wind ? 0 : 3 })),
      },
    }
    const start = use(waiting, wind)
    const regular = answerRight(choose(patch(start, { tailwind: null }), ctx), ctx)
    const boosted = answerRight(choose(reload(start), ctx), ctx)
    expect(cooldowns(boosted)).toEqual(cooldowns(regular).map((n, i) => (i === 1 ? n - 1 : n)))
    expect(battleOf(boosted).tailwind?.left).toBe(2)
    const missed = turn(start, ctx, false)
    expect(cooldowns(missed)).toEqual(cooldowns(start))
    expect(battleOf(missed).tailwind?.left).toBe(2)
    const ready = {
      ...missed,
      run: { ...runOf(missed), members: runOf(missed).members.map((m) => ({ ...m, cooldown: 0 })) },
    }
    expect(skillStatus(reload(ready), wind, ctx)).toEqual({ usable: false, reason: 'noEffect' })
  })
  it('応援を併用したら追い風で二重に短縮しない。応援で追い風そのものも早めない', () => {
    const start = use(use(setup([wind, ice, cheer]), wind), ice)
    const used = reload(use(start, cheer))
    expect(cooldowns(used)).toEqual([6, 3, 3])
    const regular = answerRight(choose(patch(used, { tailwind: null }), ctx), ctx)
    const boosted = answerRight(choose(used, ctx), ctx)
    expect(cooldowns(boosted)).toEqual(cooldowns(regular))
  })
  it('氷の心は誤答と連続正解のリセットを記録。ため・敵の順番・盾は保持し、闇隠れを温存', () => {
    const start = use(use(use(setup([ice, shadow, double], true), double), ice), shadow)
    const active = reload(patch(start, { charging: true, shield: true, enemyTurns: 3 }))
    expect(forecast(active)).toEqual({ kind: 'none' })
    expect(dangerMemberIds(hp(active, 1), ctx)).toEqual([])
    const missed = answerWrong(choose({ ...active, run: { ...runOf(active), combo: 2 } }, ctx), ctx)
    expect(battleOf(missed)).toMatchObject({
      charging: true,
      shield: true,
      enemyTurns: 3,
      prepared: battleOf(active).prepared,
      iceHeart: { left: 1 },
      shadowHide: { left: 2 },
    })
    expect(runOf(missed)).toMatchObject({
      combo: 0,
      stageAnswers: [{ correct: false }],
      questionsAnswered: 1,
    })
    expect(cooldowns(missed)).toEqual(cooldowns(active))
    const next = turn(act(reload(missed), { type: 'next' }, ctx), ctx, false)
    expect(battleOf(next).iceHeart).toBeNull()
    expect(battleOf(next).shadowHide?.left).toBe(2)
    const third = turn(next, ctx, false)
    expect(battleOf(third)).toMatchObject({
      prepared: null,
      charging: true,
      shield: true,
      enemyTurns: 3,
      shadowHide: { left: 1 },
    })
    const fourth = turn(third, ctx, false)
    expect(battleOf(fourth).shadowHide).toBeNull()
    expect(forecast(fourth)).toMatchObject({ kind: 'attack', charged: true, shielded: true })
  })
  it('正解で闇隠れだけを消費。交代で離れた仲間の技だけを解除し、勝利で全て解除', () => {
    const active = use(use(use(setup([wind, ice, shadow]), wind), ice), shadow)
    const next = turn(patch(active, { enemyHp: 999 }), ctx, true)
    expect(battleOf(next)).toMatchObject({
      tailwind: { left: 2 },
      iceHeart: { left: 1 },
      shadowHide: { left: 1 },
      enemyTurns: 0,
    })
    const progress = {
      ...active.progress,
      clearedAreaIds: content.areas.slice(0, 8).map((a) => a.id),
      companions: [...active.progress.companions, { id: double, visits: 1, exp: 0 }],
    }
    const swapped = act(
      { ...active, progress },
      { type: 'castSpell', spell: 'koutai', out: wind, in: double },
      ctx,
    )
    expect(battleOf(swapped)).toMatchObject({
      tailwind: null,
      iceHeart: { left: 1 },
      shadowHide: { left: 2 },
    })
    const won = answerRight(choose(patch(active, { enemyHp: 1 }), ctx), ctx)
    expect(battleOf(reload(won))).toMatchObject({
      enemyHp: 0,
      tailwind: null,
      iceHeart: null,
      shadowHide: null,
    })
  })
  for (const by of [ice, shadow]) {
    it.each([endure, 'sorikuzuri-snow', 'zousho-library', 'hamugia-factory'])(
      `%sと${by}はどちらを先に使っても再開後に併用不可`,
      (guard) => {
        const base = hp(setup([by, guard]), 1)
        for (const [first, second] of [
          [by, guard],
          [guard, by],
        ] as const) {
          const active = reload(use(base, first))
          expect(skillStatus(active, second, ctx)).toEqual({ usable: false, reason: 'conflict' })
        }
      },
    )
  }
})
describe('守りの輪と段5', () => {
  it('生存者だけで切り上げ分配。全体攻撃は1匹分ずつ。消費はどちらも一回', () => {
    const start = reload(use(setup([circle, wind, cover], true), circle))
    expect(battleOf(start).cover?.left).toBe(3)
    expect(skillStatus(start, cover, ctx).usable).toBe(false)
    expect(skillStatus(use(setup([circle, cover]), cover), circle, ctx).usable).toBe(false)
    const run = runOf(start)
    const two = {
      ...start,
      run: { ...run, members: run.members.map((m) => (m.id === cover ? { ...m, hp: 0 } : m)) },
    }
    for (const [base, amount, ids] of [
      [start, 3, [circle, wind, cover]],
      [two, 4, [circle, wind]],
      [patch(start, { enemyTurns: 2 }), 11, [circle, wind, cover]],
    ] as const) {
      expect(forecast(base)).toMatchObject({
        kind: 'attack',
        covered: false,
        targetIds: ids,
        low: amount,
        high: amount,
      })
      const result = answerWrong(choose(base, ctx), ctx)
      const hit = result.events.find((e) => e.type === 'enemyAttack')
      expect(hit?.hits.map((h) => h.damage)).toEqual(ids.map(() => amount))
      expect(battleOf(result).cover?.left).toBe(2)
    }
  })
  it('敵の番を飛ばした時と盾で防いだ時には減らさず、発動者の気絶で解除', () => {
    const start = use(use(use(setup([circle, wind, shadow]), circle), wind), shadow)
    const one = turn(patch(start, { shield: true }), ctx, false)
    const two = turn(one, ctx, false)
    expect(battleOf(two)).toMatchObject({ shield: true, enemyTurns: 0, cover: { left: 2 } })
    const three = turn(two, ctx, false)
    expect(battleOf(three)).toMatchObject({
      shield: false,
      enemyTurns: 1,
      cover: { left: 2 },
      tailwind: null,
    })
    const low = hp(use(use(setup([circle, wind]), circle), wind), 1)
    const defeated = answerWrong(choose(low, ctx), ctx)
    expect(battleOf(defeated)).toMatchObject({ cover: null, tailwind: null })
  })
  it('踏ん張りは段4で1、段5で2。残り1から回復はしない', () => {
    for (const evolved of [false, true]) {
      const save = setup([endure], evolved)
      expect(companionInfo(save, endure, ctx)?.tier).toBe(evolved ? 5 : 4)
      for (const n of [1, 4]) {
        const hit = answerWrong(choose(use(hp(save, n), endure), ctx), ctx)
        expect(at(runOf(hit).members, 0).hp).toBe(evolved ? Math.min(n, 2) : 1)
      }
    }
  })
})

it('闇隠れと氷の心を仲よし★2のツノナイトで応援し続けても敵の番が回る', () => {
  const base = setup([shadow, ice, cheer], true)
  let current: Save = {
    ...base,
    progress: {
      ...base.progress,
      companions: base.progress.companions.map((c) => ({
        ...c,
        visits: c.id === cheer ? BALANCE.bond.star2Visits : 1,
      })),
    },
  }
  for (let i = 1; i <= 12; i++) {
    for (const id of [shadow, ice, cheer]) {
      if (skillStatus(current, id, ctx).usable) current = use(current, id)
    }
    // 抽選順に左右されず、得意ジャンルの追加短縮なしで技の組み合わせを検査する。
    const genre = battleOf(current).genreOptions.find(
      (o) =>
        ![shadow, ice, cheer].some((id) => ctx.index.monsterById.get(id)?.favorite === o.genre),
    )?.genre
    current = turn(reload(current), ctx, i % 4 !== 0, genre)
    if (battleOf(current).enemyTurns > 0) break
  }
  expect(battleOf(current).enemyTurns).toBeGreaterThan(0)
})
