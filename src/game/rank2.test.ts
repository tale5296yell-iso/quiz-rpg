// ランク・スキルの段・ランク2の型（れんけい・おうえん・ふんばり）・いろりばた（M24 の D2・D3・D8）。
// fixtures の森（order 1）は ランク1。ランク2 の子は、テストの中で order 5 のエリアを写して足す（共有の fixtures は変えない）。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  tryAct,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import type { Area, Monster } from '../data/schema.ts'
import { at } from './array.ts'
import { BALANCE as REAL_BALANCE } from './balance.ts'
import { createGameContext, type GameContext } from './context.ts'
import {
  bondCooldown,
  companionInfo,
  isTieredSkill,
  skillCooldown,
  star2Kind,
  tierValue,
} from './party.ts'
import { skillStatus } from './skills.ts'
import { COMPANION_SKILL_IDS, type GenreId, TIERED_SKILL_IDS } from './types.ts'

// 敵の攻撃の ゆれは 0（量を決まった値で確かめる）
const BALANCE = { ...REAL_BALANCE, enemyDamageSpread: 0 }

const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
/** order 5 のエリア（ランク2）の子。キノコン（ふつう）を写した */
const SNOW_A = 'snowa-test'
const SNOW_B = 'snowb-test'
const SNOW_BOSS = 'snowboss-test'
const TRAINING_ONLY = 'trainingonly-test'

/**
 * モンスターの一部を差し替え、order 5 のエリア（ランク2）を足した ctx。
 * キノコン は森と雪のエリアの両方に出る（ふるさとは order の小さい森）
 */
function ctxWith(
  patches: Readonly<Record<string, Partial<Monster>>> = {},
  balance: typeof BALANCE = BALANCE,
): GameContext {
  const content = fixtureContent('full')
  const forest = at(content.areas, 0)
  const kinokon = content.monsters.find((m) => m.id === KINOKON)
  if (kinokon === undefined) throw new Error('キノコンがいない')
  const copies: Monster[] = [SNOW_A, SNOW_B, SNOW_BOSS, TRAINING_ONLY].map((id) => ({
    ...kinokon,
    id,
    baseId: id.replace('-test', ''),
  }))
  const snow: Area = {
    ...forest,
    id: 'snowtest',
    order: 5,
    stages: [{ ...at(forest.stages, 0), monsterIds: [SNOW_A, SNOW_B, KINOKON] }],
    bossId: SNOW_BOSS,
    trainingMonsterIds: [TRAINING_ONLY, TRAINING_ONLY, TRAINING_ONLY],
  }
  return createGameContext(
    {
      ...content,
      monsters: [...content.monsters, ...copies].map((m) => ({ ...m, ...patches[m.id] })),
      areas: [...content.areas, snow],
    },
    balance,
  )
}

const ctx = ctxWith()

/** エリアに入り、1体目の戦闘のジャンル選択まで進める。スキルはすぐ使え、敵の HP は多く（倒れない） */
function battleWith(party: readonly string[], c: GameContext, seed = 4): Save {
  const save = enter(veteran(0, party), c, seed)
  const run = runOf(save)
  return {
    ...save,
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0 })),
      battle: { ...battleOf(save), enemyHp: 999 },
    },
  }
}

function withMembers(
  save: Save,
  patch: Readonly<Record<string, Partial<{ hp: number; cooldown: number }>>>,
): Save {
  const run = runOf(save)
  return {
    ...save,
    run: { ...run, members: run.members.map((m) => ({ ...m, ...patch[m.id] })) },
  }
}

function withBattle(save: Save, patch: Partial<ReturnType<typeof battleOf>>): Save {
  return { ...save, run: { ...runOf(save), battle: { ...battleOf(save), ...patch } } }
}

/** 候補を ジャンル1つにして選ぶ（そのジャンルの問題が出る） */
function chooseOnly(save: Save, genre: GenreId, c: GameContext): Save {
  return choose(withBattle(save, { genreOptions: [{ genre }] }), c, genre)
}

const memberOf = (save: Save, id: string) => {
  const m = runOf(save).members.find((x) => x.id === id)
  if (m === undefined) throw new Error(`顔ぶれにいません: ${id}`)
  return m
}

const infoOf = (save: Save, id: string, c: GameContext = ctx) => {
  const info = companionInfo(save, id, c)
  if (info === null) throw new Error(`仲間でない: ${id}`)
  return info
}

const expAt = (level: number): number => BALANCE.expTable[level - 1] ?? 0
const { evolveLevel } = BALANCE.party
const skills = BALANCE.party.skills

describe('ランク（M24 の D3）', () => {
  it('ふるさとのエリアの順から ⌈order ÷ rankAreaSpan⌉。2つのエリアに出る子は order の小さい方。修行の子は数えない', () => {
    expect(BALANCE.party.rankAreaSpan).toBe(4)
    expect(ctx.index.rankById.get(MOKOMOKO)).toBe(1)
    expect(ctx.index.rankById.get(SNOW_A)).toBe(2)
    expect(ctx.index.rankById.get(SNOW_BOSS)).toBe(2)
    expect(ctx.index.rankById.get(KINOKON)).toBe(1)
    expect(ctx.index.rankById.has(TRAINING_ONLY)).toBe(false)
  })

  it('ランク2 の子は最大HP に ＋10%（切り上げ）。仲よし★3 の ＋10% とは足す。ランク1 の子は今のまま', () => {
    const raw = BALANCE.party.hpTypes.normal.base
    const one = veteran(0, [KINOKON, SNOW_A])
    expect(infoOf(one, KINOKON).maxHp).toBe(raw)
    expect(infoOf(one, SNOW_A)).toMatchObject({
      rank: 2,
      maxHp: Math.ceil(raw * 1.1 - 1e-9),
    })
    const star3: Save = {
      ...one,
      progress: {
        ...one.progress,
        companions: one.progress.companions.map((c) => ({
          ...c,
          visits: BALANCE.bond.star3Visits,
        })),
      },
    }
    expect(infoOf(star3, KINOKON).maxHp).toBe(Math.ceil(raw * 1.1 - 1e-9))
    // ランク2 の 2ばい は ★2 も最大HP の型なので、★3 では ランク ＋10% ＋ ★2 ＋10% ＋ ★3 ＋10%
    expect(infoOf(star3, SNOW_A).maxHp).toBe(Math.ceil(raw * 1.3 - 1e-9))
  })

  it('スキルの段は ランク ＋ 進化。ランク2・進化前の子は、ランク1 の子が進化したときと同じ値', () => {
    const young = veteran(0, [KINOKON, SNOW_A])
    const old = veteran(expAt(evolveLevel), [KINOKON, SNOW_A])
    expect(infoOf(young, KINOKON)).toMatchObject({ tier: 1, cooldown: 4 })
    expect(infoOf(young, SNOW_A)).toMatchObject({ tier: 2, cooldown: 3 })
    expect(infoOf(old, KINOKON)).toMatchObject({ tier: 2, cooldown: 3 })
    expect(infoOf(old, SNOW_A)).toMatchObject({ tier: 3, cooldown: 2 })
  })

  it('ぬしの技とレアの型は段を数えない（ランク2 の ぬしも、進化で evolvedCooldown になるだけ）', () => {
    const c = ctxWith({ [SNOW_BOSS]: { skill: 'hearth' } })
    const young = infoOf(veteran(0, [SNOW_BOSS]), SNOW_BOSS, c)
    const old = infoOf(veteran(expAt(evolveLevel), [SNOW_BOSS]), SNOW_BOSS, c)
    expect(young).toMatchObject({ rank: 2, tier: 1, cooldown: skills.hearth.cooldown })
    expect(old).toMatchObject({ rank: 2, tier: 2, cooldown: skills.hearth.evolvedCooldown })
  })

  it('仲よし★2：2ばい は ランク1 で クールタイム −1、ランク2 で最大HP（段3 で 2 から下げられないため）', () => {
    const save = veteran(expAt(evolveLevel), [KINOKON, SNOW_A])
    const star2: Save = {
      ...save,
      progress: {
        ...save.progress,
        companions: save.progress.companions.map((c) => ({
          ...c,
          visits: BALANCE.bond.star2Visits,
        })),
      },
    }
    const raw = infoOf(save, KINOKON).maxHp
    expect(infoOf(star2, KINOKON)).toMatchObject({ cooldown: 2, maxHp: raw })
    expect(infoOf(star2, SNOW_A)).toMatchObject({
      cooldown: 2,
      maxHp: Math.ceil(raw * 1.2 - 1e-9),
    })
  })
})

/**
 * 今のコンテンツで届く いちばん上の段（ランク3〔エリア9〜12〕の子が進化した段4。M28 の D2）。
 * ランク4 のエリアを足す回で 5 にする
 */
const MAX_REACHABLE_TIER = 4

describe('スキルの段の表（M24 の D3・計画レビュー G1）', () => {
  it('段1・段2 は M23 までの値と同じ（ランク1 の子の値は1つも変わらない）', () => {
    expect(skills.double.tiers.slice(0, 2)).toEqual([
      { cooldown: 4, uses: 1 },
      { cooldown: 3, uses: 1 },
    ])
    expect(skills.double.power).toBe(2)
    expect(skills.starUp.tiers.slice(0, 2)).toEqual([
      { cooldown: 3, uses: 1 },
      { cooldown: 3, uses: 2 },
    ])
    expect(skills.favoriteCall.tiers.slice(0, 2)).toEqual([
      { cooldown: 3, replaceBoost: 0, slots: 1 },
      { cooldown: 2, replaceBoost: 0, slots: 1 },
    ])
    expect(skills.quickRead.tiers.slice(0, 2)).toEqual([
      { cooldown: 4, amount: 2 },
      { cooldown: 4, amount: 3 },
    ])
    expect(skills.cover.tiers.slice(0, 2)).toEqual([
      { cooldown: 3, times: 1 },
      { cooldown: 3, times: 2 },
    ])
    for (const skill of TIERED_SKILL_IDS) {
      if (skills[skill].fromTier === 1) {
        expect(star2Kind(skill, 1, BALANCE), skill).toBe(
          skill === 'favoriteCall' ? 'maxHp' : 'cooldown',
        )
      }
    }
  })

  it('段が1つ上がるたびに、数字が必ず1つ以上変わる（どの型も。今ある いちばん上のランク ＋ 進化の段まで）', () => {
    // 書いてある段の数ではなく、届く段まで確かめる（段4 を書き忘れて最後の値に落ちても通らないように。M28 の計画レビュー E3）
    for (const skill of TIERED_SKILL_IDS) {
      const { fromTier } = skills[skill]
      for (let tier = fromTier + 1; tier <= MAX_REACHABLE_TIER; tier++) {
        expect(tierValue(skills[skill], tier), `${skill} 段${tier}`).not.toEqual(
          tierValue(skills[skill], tier - 1),
        )
      }
    }
  })

  it('仲よし★2 は、その子が届く段のどこでも空振りしない（クールタイム −1 の型は 3 以上から下げる）', () => {
    const ranks = BALANCE.party.rankHpBonus.map((_b, i) => i + 1)
    const active = COMPANION_SKILL_IDS.filter((s) => s !== 'shards' && s !== 'expUp')
    for (const skill of active) {
      const tiered = isTieredSkill(skill)
      const first = isTieredSkill(skill) ? skills[skill].fromTier : 1
      for (const rank of ranks.filter((r) => !tiered || r >= first)) {
        if (star2Kind(skill, rank, BALANCE) !== 'cooldown') continue
        // ランクの型は段 rank と rank＋1、ぬしの技は段1（進化前）と段2（進化）
        const tiers = tiered ? [rank, rank + 1] : [1, 2]
        for (const tier of tiers) {
          const base = skillCooldown(skill, tier, BALANCE)
          expect(base, `${skill} ランク${rank} 段${tier}`).toBeGreaterThanOrEqual(3)
          expect(bondCooldown(base, skill, rank, 2, BALANCE)).toBeLessThan(base)
        }
      }
    }
  })
})

describe('れんけい（chain。M24 の D2）', () => {
  // キノコン（たべもの）・モココ（たべもの に変える）・ドングリ（スポーツ）。キノコン が れんけい
  const c = ctxWith({
    [KINOKON]: { skill: 'chain' },
    [MOKOMOKO]: { favorite: 'tabemono' },
  })
  const party = [KINOKON, MOKOMOKO, DONGURI]
  const cap = tierValue(skills.chain, 1).cap
  /** 候補に、得意が合う子のいる ジャンル（たべもの）を入れる */
  const chainReady = (save: Save): Save =>
    withBattle(save, { genreOptions: [{ genre: 'tabemono' }, { genre: 'rika' }] })

  it('どの候補にも得意が合う子がいなければ、効き目が無いので押せない（M24 の実装レビュー）', () => {
    const none = withBattle(battleWith(party, c), {
      genreOptions: [{ genre: 'rika' }, { genre: 'rekishi' }],
    })
    expect(skillStatus(none, KINOKON, c)).toEqual({ usable: false, reason: 'noEffect' })
    expect(tryAct(none, { type: 'useSkill', companionId: KINOKON }, c)).toBe(none)
  })

  it('ため の枠に入る（power は段の上限）。ため の枠が埋まっていれば押せない', () => {
    const used = act(
      chainReady(battleWith(party, c)),
      { type: 'useSkill', companionId: KINOKON },
      c,
    )
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: KINOKON, skill: 'chain' }])
    expect(battleOf(used).prepared).toEqual({
      kind: 'chain',
      by: KINOKON,
      power: cap,
      left: 1,
      keepOnMiss: false,
    })
    const other = ctxWith({
      [KINOKON]: { skill: 'chain' },
      [MOKOMOKO]: { skill: 'chain', favorite: 'tabemono' },
    })
    const filled = act(
      chainReady(battleWith(party, other)),
      { type: 'useSkill', companionId: KINOKON },
      other,
    )
    expect(skillStatus(filled, MOKOMOKO, other)).toEqual({ usable: false, reason: 'slot' })
  })

  it('正解で、答えたジャンルが得意な仲間の数だけ（上限まで）攻撃した全員に足す。合う子が 0 なら ＋0 で消える', () => {
    const base = chainReady(battleWith(party, c))
    const used = act(base, { type: 'useSkill', companionId: KINOKON }, c)
    const plain = answerRight(chooseOnly(base, 'tabemono', c), c)
    const hit = answerRight(chooseOnly(used, 'tabemono', c), c)
    const damage = (s: Save) => {
      const e = s.events.find((x) => x.type === 'playerAttack')
      return e?.type === 'playerAttack' ? e.damage : -1
    }
    expect(hit.events.find((e) => e.type === 'playerAttack')).toMatchObject({ kind: 'chain' })
    expect(damage(hit)).toBe(damage(plain) + Math.min(2, cap) * party.length)
    expect(battleOf(hit).prepared).toBeNull()
    // 合う子が 0 のジャンル（りか）
    const none = answerRight(chooseOnly(used, 'rika', c), c)
    const plainNone = answerRight(chooseOnly(base, 'rika', c), c)
    expect(damage(none)).toBe(damage(plainNone))
    expect(battleOf(none).prepared).toBeNull()
  })

  it('まちがえたら消える', () => {
    const used = act(
      chainReady(battleWith(party, c)),
      { type: 'useSkill', companionId: KINOKON },
      c,
    )
    const lost = answerWrong(chooseOnly(used, 'tabemono', c), c)
    expect(lost.events).toContainEqual({ type: 'preparedLost', prepared: 'chain' })
    expect(battleOf(lost).prepared).toBeNull()
  })
})

describe('おうえん（cheer。M24 の D2）', () => {
  const c = ctxWith({
    [KINOKON]: { skill: 'cheer' },
    [DONGURI]: { skill: 'resetAllies' },
  })
  const party = [KINOKON, MOKOMOKO, DONGURI]
  const amount = tierValue(skills.cheer, 1).amount

  it('ほかの仲間の クールタイムを amount ずつ へらす。戻す技を持つ子・気絶した子には効かない', () => {
    const save = withMembers(battleWith(party, c), {
      [MOKOMOKO]: { cooldown: 3 },
      [DONGURI]: { cooldown: 5 },
    })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: KINOKON, skill: 'cheer' }])
    expect(memberOf(used, MOKOMOKO).cooldown).toBe(Math.max(0, 3 - amount))
    expect(memberOf(used, DONGURI).cooldown).toBe(5)
    expect(memberOf(used, KINOKON).cooldown).toBe(infoOf(save, KINOKON, c).cooldown)
    const fainted = withMembers(save, { [MOKOMOKO]: { hp: 0, cooldown: 3 } })
    expect(skillStatus(fainted, KINOKON, c)).toEqual({ usable: false, reason: 'noEffect' })
  })

  it('ちえのおしえ からも おうえん の子は外れる（両方向）', () => {
    const save = withMembers(battleWith(party, c), {
      [KINOKON]: { cooldown: 2 },
      [MOKOMOKO]: { cooldown: 3 },
    })
    const reset = act(save, { type: 'useSkill', companionId: DONGURI }, c)
    expect(memberOf(reset, MOKOMOKO).cooldown).toBe(0)
    expect(memberOf(reset, KINOKON).cooldown).toBe(2)
  })
})

describe('ふんばり（endure。M24 の D2）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'endure' } })
  const party = [KINOKON, MOKOMOKO]
  /** 敵の攻撃力（ゆれ 0） */
  const attackOf = (save: Save, cc: GameContext = c) =>
    cc.index.monsterById.get(battleOf(save).monsterId)?.attack ?? 0

  it('使ったターンの敵の番、ねらわれた子は HP 0 にならず 1 で残る。使わない番は気絶する', () => {
    const base = battleWith(party, c)
    const low = withMembers(base, { [KINOKON]: { hp: 1 }, [MOKOMOKO]: { hp: 1 } })
    expect(skillStatus(low, KINOKON, c)).toEqual({ usable: true })
    const used = act(low, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: KINOKON, skill: 'endure' }])
    const hit = answerWrong(choose(used, c), c)
    const attack = hit.events.find((e) => e.type === 'enemyAttack')
    expect(attack?.type === 'enemyAttack' ? attack.hits.map((h) => h.hpAfter) : []).toEqual([1])
    expect(attack).toMatchObject({ fatal: false })
    expect(runOf(hit).members.every((m) => m.hp === 1)).toBe(true)
    // 次のターン（skillUsers が空になる）は効かない
    const next = act(hit, { type: 'next' }, c)
    const again = answerWrong(choose(next, c), c)
    const second = again.events.find((e) => e.type === 'enemyAttack')
    expect(second?.type === 'enemyAttack' ? second.hits.every((h) => h.fainted) : false).toBe(
      attackOf(low) > 0,
    )
  })

  it('全体攻撃でも、全員が HP 1 で残る', () => {
    const sweep = ctxWith({ [KINOKON]: { skill: 'endure' }, [MOKOMOKO]: { sweep: true } })
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const base = battleWith(party, sweep, seed)
      if (battleOf(base).monsterId !== MOKOMOKO) continue
      const low = withBattle(withMembers(base, { [KINOKON]: { hp: 1 }, [MOKOMOKO]: { hp: 1 } }), {
        enemyTurns: BALANCE.bossSweep.every - 1,
      })
      const used = act(low, { type: 'useSkill', companionId: KINOKON }, sweep)
      const hit = answerWrong(choose(used, sweep), sweep)
      expect(hit.events.find((e) => e.type === 'enemyAttack')).toMatchObject({
        sweep: true,
        fatal: false,
      })
      expect(runOf(hit).members.map((m) => m.hp)).toEqual([1, 1])
      return
    }
    throw new Error('モココ の戦闘が見つからない')
  })

  it('押せない：だれも倒れそうにない（safe）・次の番は ためる（noAttack）', () => {
    const full = battleWith(party, c)
    expect(skillStatus(full, KINOKON, c)).toEqual({ usable: false, reason: 'safe' })
    const charge = ctxWith({ [KINOKON]: { skill: 'endure' }, [MOKOMOKO]: { charge: true } })
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const base = battleWith(party, charge, seed)
      if (battleOf(base).monsterId !== MOKOMOKO) continue
      const low = withMembers(base, { [KINOKON]: { hp: 1 } })
      const before = withBattle(low, { enemyTurns: BALANCE.bossCharge.every - 2 })
      expect(skillStatus(before, KINOKON, charge)).toEqual({ usable: false, reason: 'noAttack' })
      // ためた後の つよい攻撃の番は押せる
      const strong = withBattle(low, { charging: true, enemyTurns: BALANCE.bossCharge.every - 1 })
      expect(skillStatus(strong, KINOKON, charge)).toEqual({ usable: true })
      return
    }
    throw new Error('モココ の戦闘が見つからない')
  })
})

describe('いろりばた（hearth。ぬしの技。M24 の D2）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'hearth' } })
  const party = [KINOKON, MOKOMOKO, DONGURI]

  it('気絶している仲間を全員、最大HP の半分（切り上げ）で起こす', () => {
    const save = withMembers(battleWith(party, c), {
      [MOKOMOKO]: { hp: 0, cooldown: 2 },
      [DONGURI]: { hp: 0 },
    })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(used.events).toEqual([{ type: 'companionSkill', companionId: KINOKON, skill: 'hearth' }])
    for (const id of [MOKOMOKO, DONGURI]) {
      const max = infoOf(save, id, c).maxHp
      expect(memberOf(used, id).hp).toBe(Math.ceil(max * skills.hearth.healRate - 1e-9))
    }
    expect(memberOf(used, MOKOMOKO).cooldown).toBe(2)
    expect(memberOf(used, KINOKON).cooldown).toBe(skills.hearth.cooldown)
  })

  it('気絶している子がいなければ押せない', () => {
    const save = battleWith(party, c)
    expect(skillStatus(save, KINOKON, c)).toEqual({ usable: false, reason: 'noneFainted' })
    expect(tryAct(save, { type: 'useSkill', companionId: KINOKON }, c)).toBe(save)
  })
})
