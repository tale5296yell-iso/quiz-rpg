// M28 の仕組み：ランク3の型（まけない2ばい・おこす）と段4（D2）、ショカンの ひらくほん（D3）、
// いその みとおし と、敵のねらいの決め方（D4）。
// fixtures の森（order 1）は ランク1。ランク3 の子は、テストの中で order 9 のエリアを写して足す（共有の fixtures は変えない）。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  tryAct,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { GenreOption, Save } from '../data/saveSchema.ts'
import type { Area, Monster } from '../data/schema.ts'
import { at } from './array.ts'
import { type Balance, BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import { aimIndex, enemyIntent } from './enemyIntent.ts'
import { companionInfo } from './party.ts'
import { skillStatus } from './skills.ts'
import { canCast } from './spells.ts'
import type { GenreId } from './types.ts'

// 敵の攻撃の ゆれは 0（量を決まった値で確かめる）
const BALANCE: Balance = { ...REAL_BALANCE, enemyDamageSpread: 0 }

/** order 9 のエリア（ランク3）の子。キノコン（ふつう・得意 たべもの）を写した */
const LIB_A = 'liba-test'
const LIB_B = 'libb-test'
const LIB_C = 'libc-test'
const LIB_BOSS = 'libboss-test'
const PARTY = [LIB_A, LIB_B, LIB_C]
/** 得意（LIB_A は キノコンのまま たべもの） */
const FAVORITES: readonly GenreId[] = ['tabemono', 'rekishi', 'chiri']
const CLEARS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']

function ctxWith(patches: Readonly<Record<string, Partial<Monster>>> = {}): GameContext {
  const content = fixtureContent('full')
  const forest = at(content.areas, 0)
  const kinokon = content.monsters.find((m) => m.id === 'kinokon-forest')
  if (kinokon === undefined) throw new Error('キノコンがいない')
  const base: Readonly<Record<string, Partial<Monster>>> = {
    [LIB_B]: { favorite: 'rekishi' },
    [LIB_C]: { favorite: 'chiri' },
  }
  const copies: Monster[] = [LIB_A, LIB_B, LIB_C, LIB_BOSS].map((id) => ({
    ...kinokon,
    id,
    baseId: id.replace('-test', ''),
    ...base[id],
  }))
  const library: Area = {
    ...forest,
    id: 'librarytest',
    order: 9,
    stages: [{ ...at(forest.stages, 0), monsterIds: [LIB_A, LIB_B, LIB_C] }],
    bossId: LIB_BOSS,
  }
  return createGameContext(
    {
      ...content,
      monsters: [...content.monsters, ...copies].map((m) => ({ ...m, ...patches[m.id] })),
      areas: [...content.areas, library],
    },
    BALANCE,
  )
}

const expAt = (level: number): number => BALANCE.expTable[level - 1] ?? 0
const EVOLVED = expAt(BALANCE.party.evolveLevel)
const skills = BALANCE.party.skills

/** ぬしを clears 体 倒したプレイヤー（顔ぶれは party） */
function player(clears = 0, exp = 0, party: readonly string[] = PARTY): Save {
  const v = veteran(exp, party)
  return { ...v, progress: { ...v.progress, clearedAreaIds: CLEARS.slice(0, clears) } }
}

/** 森に入り、1体目の戦闘のジャンル選択まで進める。スキルはすぐ使え、敵の HP は多い（倒れない） */
function battleWith(save: Save, c: GameContext, seed = 4): Save {
  const entered = enter(save, c, seed)
  const run = runOf(entered)
  return {
    ...entered,
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0 })),
      battle: { ...battleOf(entered), enemyHp: 999 },
    },
  }
}

function withBattle(save: Save, patch: Partial<ReturnType<typeof battleOf>>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...patch } } }
}

function withHp(save: Save, hp: Readonly<Record<string, number>>): Save {
  const run = runOf(save)
  return {
    ...save,
    run: { ...run, members: run.members.map((m) => ({ ...m, hp: hp[m.id] ?? m.hp })) },
  }
}

const memberOf = (save: Save, id: string) => {
  const m = runOf(save).members.find((x) => x.id === id)
  if (m === undefined) throw new Error(`顔ぶれにいません: ${id}`)
  return m
}

const maxHpOf = (save: Save, id: string, c: GameContext) => {
  const info = companionInfo(save, id, c)
  if (info === null) throw new Error(`仲間でない: ${id}`)
  return info.maxHp
}

/** 候補（★つき）。どれも 得意でない（たべもの・れきし・ちり を含まない） */
const PLAIN: GenreOption[] = [
  { genre: 'ikimono', stars: 1 },
  { genre: 'rika', stars: 1 },
  { genre: 'kotoba', stars: 1 },
  { genre: 'eigo', stars: 1 },
]

describe('ランク3 と段（M28 の D2）', () => {
  const c = ctxWith()

  it('order 9 のエリアの子は ランク3。段は 3、進化すると 4', () => {
    expect(c.index.rankById.get(LIB_A)).toBe(3)
    expect(companionInfo(player(), LIB_A, c)).toMatchObject({ rank: 3, tier: 3 })
    expect(companionInfo(player(0, EVOLVED), LIB_A, c)).toMatchObject({ rank: 3, tier: 4 })
  })

  it('2ばい は段4 で CT を下げず、2回の正解まで効く', () => {
    const cc = ctxWith({ [LIB_A]: { skill: 'double' } })
    const young = act(battleWith(player(), cc), { type: 'useSkill', companionId: LIB_A }, cc)
    expect(battleOf(young).prepared).toMatchObject({ kind: 'double', left: 1 })
    expect(memberOf(young, LIB_A).cooldown).toBe(2)
    const old = act(
      battleWith(player(0, EVOLVED), cc),
      { type: 'useSkill', companionId: LIB_A },
      cc,
    )
    expect(battleOf(old).prepared).toMatchObject({ kind: 'double', left: 2, keepOnMiss: false })
    expect(memberOf(old, LIB_A).cooldown).toBe(2)
  })

  it('とくいよび は段4 で 2つの枠を得意に替える（段3 は1つ）', () => {
    const cc = ctxWith({ [LIB_A]: { skill: 'favoriteCall' } })
    const count = (exp: number) => {
      const save = withBattle(battleWith(player(0, exp), cc), { genreOptions: PLAIN })
      const used = act(save, { type: 'useSkill', companionId: LIB_A }, cc)
      const genres = battleOf(used).genreOptions.map((o) => o.genre)
      expect(new Set(genres).size).toBe(genres.length)
      return genres.filter((g) => FAVORITES.includes(g)).length
    }
    expect(count(0)).toBe(1)
    expect(count(EVOLVED)).toBe(2)
  })
})

describe('まけない2ばい（steadyDouble。ランク3。M28 の D2）', () => {
  const c = ctxWith({ [LIB_A]: { skill: 'steadyDouble' } })

  it('2倍の ため。まちがえても消えない。CT は 2ばい（段3 で 2）より1つ重い 3', () => {
    const used = act(battleWith(player(), c), { type: 'useSkill', companionId: LIB_A }, c)
    expect(used.events).toEqual([
      { type: 'companionSkill', companionId: LIB_A, skill: 'steadyDouble' },
    ])
    expect(battleOf(used).prepared).toEqual({
      kind: 'double',
      by: LIB_A,
      power: 2,
      left: 1,
      keepOnMiss: true,
    })
    expect(memberOf(used, LIB_A).cooldown).toBe(3)
    const missed = answerWrong(choose(used, c), c)
    expect(battleOf(missed).prepared).toMatchObject({ kind: 'double', left: 1 })
    expect(missed.events.some((e) => e.type === 'preparedLost')).toBe(false)
  })

  it('進化（段4）で 2回の正解まで', () => {
    const used = act(battleWith(player(0, EVOLVED), c), { type: 'useSkill', companionId: LIB_A }, c)
    expect(battleOf(used).prepared).toMatchObject({ left: 2, keepOnMiss: true })
    expect(skills.steadyDouble.fromTier).toBe(3)
  })

  it('ジャンル選択のときだけ・ため の枠が埋まっていれば押せない', () => {
    const save = battleWith(player(), c)
    expect(skillStatus(choose(save, c), LIB_A, c)).toEqual({ usable: false, reason: 'phase' })
    const full = withBattle(save, {
      prepared: { kind: 'starUp', by: LIB_B, power: 1, left: 1, keepOnMiss: false },
    })
    expect(skillStatus(full, LIB_A, c)).toEqual({ usable: false, reason: 'slot' })
  })
})

describe('おこす（revive。ランク3。M28 の D2・Q3）', () => {
  it('気絶した子を1匹、最大HP の半分（切り上げ）で起こす。同じ最大HP なら顔ぶれの並びの先', () => {
    const c = ctxWith({ [LIB_A]: { skill: 'revive' } })
    const save = withHp(battleWith(player(), c), { [LIB_B]: 0, [LIB_C]: 0 })
    const used = act(save, { type: 'useSkill', companionId: LIB_A }, c)
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: LIB_A, skill: 'revive' }])
    expect(memberOf(used, LIB_B).hp).toBe(Math.ceil(maxHpOf(save, LIB_B, c) / 2))
    expect(memberOf(used, LIB_C).hp).toBe(0)
    expect(memberOf(used, LIB_A).cooldown).toBe(skills.revive.tiers[0].cooldown)
  })

  it('最大HP の いちばん高い子を起こす', () => {
    const c = ctxWith({ [LIB_A]: { skill: 'revive' }, [LIB_C]: { hpType: 'sturdy' } })
    const save = withHp(battleWith(player(), c), { [LIB_B]: 0, [LIB_C]: 0 })
    expect(maxHpOf(save, LIB_C, c)).toBeGreaterThan(maxHpOf(save, LIB_B, c))
    const used = act(save, { type: 'useSkill', companionId: LIB_A }, c)
    expect(memberOf(used, LIB_C).hp).toBeGreaterThan(0)
    expect(memberOf(used, LIB_B).hp).toBe(0)
  })

  it('進化（段4）は HP 満タンで起こす。気絶した子がいなければ押せない', () => {
    const c = ctxWith({ [LIB_A]: { skill: 'revive' } })
    const save = withHp(battleWith(player(0, EVOLVED), c), { [LIB_B]: 0 })
    const used = act(save, { type: 'useSkill', companionId: LIB_A }, c)
    expect(memberOf(used, LIB_B).hp).toBe(maxHpOf(save, LIB_B, c))
    const none = battleWith(player(), c)
    expect(skillStatus(none, LIB_A, c)).toEqual({ usable: false, reason: 'noneFainted' })
    expect(tryAct(none, { type: 'useSkill', companionId: LIB_A }, c)).toBe(none)
  })
})

describe('ひらくほん（openBook。ショカン。M28 の D3）', () => {
  const c = ctxWith({ [LIB_A]: { skill: 'openBook' } })

  it('得意でない枠を、入れ替えられる分だけ全部 得意のジャンルに替え、★を ＋1', () => {
    const save = withBattle(battleWith(player(), c), { genreOptions: PLAIN })
    const used = act(save, { type: 'useSkill', companionId: LIB_A }, c)
    expect(used.events).toEqual([
      { type: 'companionSkill', companionId: LIB_A, skill: 'openBook' },
      { type: 'genreOptionsRefreshed' },
    ])
    const options = battleOf(used).genreOptions
    const replaced = options.filter((o) => FAVORITES.includes(o.genre))
    // 得意は3つ、枠は4つ：3つが替わり、1つは そのまま
    expect(replaced.map((o) => o.genre).sort()).toEqual([...FAVORITES].sort())
    for (const o of replaced) expect(o.stars ?? 0).toBeGreaterThanOrEqual(2)
    expect(options.filter((o) => !FAVORITES.includes(o.genre))).toHaveLength(1)
    expect(memberOf(used, LIB_A).cooldown).toBe(skills.openBook.cooldown)
  })

  it('分かっている敵の弱点の枠は替えない', () => {
    const save = withBattle(battleWith(player(), c), { genreOptions: PLAIN })
    const monsterId = battleOf(save).monsterId
    const weakness = c.index.monsterById.get(monsterId)?.weakness
    expect(PLAIN.some((o) => o.genre === weakness)).toBe(true)
    const known: Save = {
      ...save,
      bestiary: {
        ...save.bestiary,
        [monsterId]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false },
      },
    }
    const used = act(known, { type: 'useSkill', companionId: LIB_A }, c)
    expect(battleOf(used).genreOptions.some((o) => o.genre === weakness)).toBe(true)
  })

  it('全部の枠が もう得意なら押せない。ジャンル選択のときだけ', () => {
    const all = withBattle(battleWith(player(), c), {
      genreOptions: FAVORITES.map((genre) => ({ genre, stars: 1 })),
    })
    expect(skillStatus(all, LIB_A, c)).toEqual({ usable: false, reason: 'noEffect' })
    const plain = withBattle(battleWith(player(), c), { genreOptions: PLAIN })
    expect(skillStatus(choose(plain, c), LIB_A, c)).toEqual({ usable: false, reason: 'phase' })
  })

  it('進化で CT 5（ぬしの技。段を数えない）', () => {
    expect(companionInfo(player(0, EVOLVED), LIB_A, c)).toMatchObject({
      cooldown: skills.openBook.evolvedCooldown,
    })
    expect(skills.openBook).toMatchObject({ cooldown: 6, evolvedCooldown: 5, starBoost: 1 })
  })
})

describe('みとおし（mitooshi。M28 の D4）と、敵のねらい', () => {
  const c = ctxWith()

  it('ぬしを9体 倒すと覚える。ジャンル選択か、答える前に使える', () => {
    expect(BALANCE.spells.mitooshi.learnAfterClears).toBe(9)
    const ready = battleWith(player(9), c)
    expect(canCast(ready, 'mitooshi', c)).toBe(true)
    expect(canCast(battleWith(player(8), c), 'mitooshi', c)).toBe(false)
    const asked = choose(ready, c)
    expect(canCast(asked, 'mitooshi', c)).toBe(true)
    expect(canCast(answerWrong(asked, c), 'mitooshi', c)).toBe(false)
  })

  it('先に見せた ねらいと量が、そのまま 敵の攻撃になる（状態は クールタイムしか変えない）', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const ready = battleWith(player(9), c, seed)
      const cast = act(ready, { type: 'castSpell', spell: 'mitooshi' }, c)
      expect(battleOf(cast)).toEqual(battleOf(ready))
      expect(runOf(cast).spellCooldowns.mitooshi).toBe(BALANCE.spells.mitooshi.cooldown)
      const event = cast.events[0]
      if (event?.type !== 'spellCast' || event.spell !== 'mitooshi') throw new Error('知らせが無い')
      expect(event.intent).toBe('attack')
      const answered = answerWrong(choose(cast, c), c)
      const attacked = [...answered.events, ...act(answered, { type: 'next' }, c).events].find(
        (e) => e.type === 'enemyAttack',
      )
      if (attacked?.type !== 'enemyAttack') throw new Error('敵の攻撃が無い')
      expect(attacked.hits.map((h) => h.targetId)).toEqual(event.targetIds)
      expect(attacked.hits.map((h) => h.damage)).toEqual(event.targetIds.map(() => event.low))
      expect(event.low).toBe(event.high)
    }
  })

  it('ためる番は charge、たてが立っていれば shielded、かばう なら その子', () => {
    const forest = fixtureContent('full').monsters.filter((m) => m.id.endsWith('-forest'))
    const charging = ctxWith(Object.fromEntries(forest.map((m) => [m.id, { charge: true }])))
    const ready = battleWith(player(9), charging)
    const monster = charging.index.monsterById.get(battleOf(ready).monsterId)
    if (monster === undefined) throw new Error('敵がいない')
    const run = runOf(ready)
    const at2 = { ...battleOf(ready), enemyTurns: BALANCE.bossCharge.every - 2 }
    expect(enemyIntent(run, at2, monster, BALANCE)).toEqual({ kind: 'charge' })
    const shielded = { ...battleOf(ready), shield: true }
    expect(enemyIntent(run, shielded, monster, BALANCE)).toMatchObject({ shielded: true })
    const covered = { ...battleOf(ready), cover: { by: LIB_C, left: 1 } }
    expect(enemyIntent(run, covered, monster, BALANCE)).toMatchObject({
      covered: true,
      targetIds: [LIB_C],
    })
  })

  it('ねらう子は、同じ状態なら いつも同じ。番が進むと いろいろな子に当たる', () => {
    const run = { areaId: 'forest', defeatedCount: 0 }
    const ids = [LIB_A, LIB_B, LIB_C]
    const monster = { id: 'kinokon-forest', baseId: 'kinokon' }
    const seen = new Set<number>()
    for (let turns = 0; turns < 30; turns++) {
      const battle = { charging: false, enemyTurns: turns }
      const index = aimIndex(run, battle, ids, monster, BALANCE)
      expect(aimIndex(run, battle, ids, monster, BALANCE)).toBe(index)
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThan(ids.length)
      seen.add(index)
    }
    expect(seen.size).toBe(ids.length)
    expect(aimIndex(run, { charging: false, enemyTurns: 0 }, [LIB_A], monster, BALANCE)).toBe(0)
  })

  it('魔王の星の矢は続けて同じ子を狙わず、2本ともみとおしと一致する。かばうがあれば優先', () => {
    const cc = ctxWith({ [LIB_BOSS]: { baseId: 'maou', charge: true, sweep: true } })
    const monster = cc.index.monsterById.get(LIB_BOSS)
    if (monster === undefined) throw new Error('魔王がいない')
    const start = withBattle(battleWith(player(9, EVOLVED), cc), {
      monsterId: LIB_BOSS,
      isBoss: true,
    })
    const arrow = (save: Save) => {
      const intent = enemyIntent(runOf(save), battleOf(save), monster, BALANCE)
      const after = answerWrong(choose(save, cc), cc)
      const attack = after.events.find((e) => e.type === 'enemyAttack')
      if (!attack) throw new Error('星の矢が飛んでいない')
      const target = at(attack.hits, 0).targetId
      expect(attack.hits).toHaveLength(1)
      expect(intent).toMatchObject({
        kind: 'attack',
        charged: false,
        sweep: false,
        targetIds: [target],
        low: attack.damage,
        high: attack.damage,
      })
      return { after, target }
    }
    const first = arrow(start)
    const next = act(first.after, { type: 'next' }, cc)
    const second = arrow(next)
    expect(second.target).toBe(PARTY[(PARTY.indexOf(first.target) + 1) % PARTY.length])
    const covered = withBattle(next, { cover: { by: first.target, left: 1 } })
    expect(arrow(covered).target).toBe(first.target)
    expect(arrow(withHp(next, { [LIB_B]: 0, [LIB_C]: 0 })).target).toBe(LIB_A)
  })
})
