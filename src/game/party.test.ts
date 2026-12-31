// 仲間（M19 の N1〜N4・N12、D4・D5・D7）：最大HP・進化・クールタイム・経験値の配り方・けいけんアップ・
// ボスに負けたときの経験値。数値は BALANCE から計算する（直書きしない）。
// 共有の fixtures は変えず、テストの中で写した content の子を けいけんアップ にする。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  fightUntilEnd,
  runOf,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { GameEvent, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import {
  companionInfo,
  companionMaxHp,
  expRateOf,
  isEvolved,
  type Member,
  setParty,
  skillCooldown,
  victoryGains,
} from './party.ts'
import { HP_TYPES } from './types.ts'

/** けいけんアップ に変えた子（ハナピョン・ピヨコロ） */
const EXP_UP = 'hanapyon-forest'
const EXP_UP_2 = 'piyokoro-forest'
/** つれていかない仲間 */
const LEFT_BEHIND = 'mokomoko-forest'

const ctx = (() => {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) =>
        m.id === EXP_UP || m.id === EXP_UP_2 ? { ...m, skill: 'expUp' as const } : m,
      ),
    },
    { ...BALANCE, shuffleChance: 0 },
  )
})()

const { party, expTable } = BALANCE
const { evolveLevel } = party
/** Lv の頭の経験値 */
const expAt = (level: number): number => expTable[level - 1] ?? 0
const { double } = party.skills
const { expUp } = party.skills
/** 2ばい の段2（ランク1 の子が進化したとき）の クールタイム */
const EVOLVED_DOUBLE = double.tiers[1]?.cooldown ?? 0

function monsterOf(id: string): Monster {
  const m = ctx.index.monsterById.get(id)
  if (m === undefined) throw new Error(`${id} がいません`)
  return m
}

/** 仲間（ids とそれぞれの経験値）。顔ぶれは partyIds */
function withCompanions(
  companions: readonly { id: string; exp: number }[],
  partyIds: readonly string[],
  difficulty: Save['profile']['difficulty'] = 'relaxed',
): Save {
  const save = veteran()
  return {
    ...save,
    profile: { ...save.profile, difficulty },
    progress: {
      ...save.progress,
      companions: companions.map((c) => ({ ...c, visits: 1 })),
      party: [...partyIds],
    },
  }
}

function patchMembers(save: Save, patch: (m: Member) => Member): Save {
  const run = runOf(save)
  return { ...save, run: { ...run, members: run.members.map(patch) } }
}

function withEnemyHp(save: Save, enemyHp: number): Save {
  const run = runOf(save)
  return { ...save, run: { ...run, battle: { ...battleOf(save), enemyHp } } }
}

/** 森のザコ戦に入り、敵の HP を1にして正解し、とどめの結果表示（「次へ」の前）まで進める */
function finishingBlow(save: Save): Save {
  const s = answerRight(choose(withEnemyHp(enter(save, ctx), 1), ctx, 'ikimono'), ctx)
  expect(battleOf(s).enemyHp).toBe(0)
  return s
}

function eventsOf<T extends GameEvent['type']>(save: Save, type: T) {
  return save.events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}

function gainedOf(save: Save): number {
  const gained = eventsOf(save, 'expGained')
  expect(gained).toHaveLength(1)
  return gained[0]?.amount ?? 0
}

const expOf = (save: Save, id: string) => save.progress.companions.find((c) => c.id === id)?.exp

describe('最大HP・進化・クールタイム（純粋関数）', () => {
  it('最大HP は HP の型ごとに base ＋ perLevel ×（Lv − 1）', () => {
    for (const hpType of HP_TYPES) {
      const monster: Monster = { ...monsterOf(FIRST_COMPANION), hpType }
      const t = party.hpTypes[hpType]
      expect(companionMaxHp(monster, 1, BALANCE), hpType).toBe(t.base)
      expect(companionMaxHp(monster, 5, BALANCE), hpType).toBe(t.base + t.perLevel * 4)
    }
    // 型の段：じょうぶ ＞ ふつう ＞ きゃしゃ
    expect(party.hpTypes.sturdy.base).toBeGreaterThan(party.hpTypes.normal.base)
    expect(party.hpTypes.normal.base).toBeGreaterThan(party.hpTypes.frail.base)
  })

  it('evolveLevel に届くと進化し、ランクの型は段が1つ上がる（クールタイムが段2 の値。M24 の D3）', () => {
    expect(isEvolved(evolveLevel - 1, BALANCE)).toBe(false)
    expect(isEvolved(evolveLevel, BALANCE)).toBe(true)
    expect(skillCooldown('double', 1, BALANCE)).toBe(double.tiers[0].cooldown)
    expect(skillCooldown('double', 2, BALANCE)).toBe(EVOLVED_DOUBLE)
    // つれているだけで効くスキルは 0
    expect(skillCooldown('expUp', 2, BALANCE)).toBe(0)
  })

  it('companionInfo は経験値から Lv・最大HP・クールタイム・進化を計算する', () => {
    const save = withCompanions([{ id: FIRST_COMPANION, exp: expAt(evolveLevel) }], [])
    const monster = monsterOf(FIRST_COMPANION)
    expect(companionInfo(save, FIRST_COMPANION, ctx)).toEqual({
      id: FIRST_COMPANION,
      monster,
      art: { n: '2倍', ct: 3, turns: 2, amt: 0, extra: 0 },
      level: evolveLevel,
      maxHp: companionMaxHp(monster, evolveLevel, BALANCE),
      cooldown: EVOLVED_DOUBLE,
      evolved: true,
      rank: 1,
      tier: 2,
      visits: 1,
      bond: 1,
      shardsAmount: 0,
      expRate: 1,
    })
    expect(companionInfo(save, 'nobody', ctx)).toBeNull()
  })
})

describe('Lv9 → Lv10 の勝利で進化する（gainExp）', () => {
  it('levelUp の evolved が true になり、その子の待ちが evolvedCooldown 以下に切り詰められる。HP も増える', () => {
    const save = withCompanions(
      [{ id: FIRST_COMPANION, exp: expAt(evolveLevel) - 1 }],
      [FIRST_COMPANION],
    )
    const before = patchMembers(finishingBlow(save), (m) => ({
      ...m,
      hp: m.hp - 1,
      cooldown: double.tiers[0].cooldown,
    }))
    const won = act(before, { type: 'next' }, ctx)
    expect(battleOf(won).phase).toBe('won')
    const hpType = party.hpTypes[monsterOf(FIRST_COMPANION).hpType]
    expect(eventsOf(won, 'levelUp')).toEqual([
      {
        type: 'levelUp',
        companionId: FIRST_COMPANION,
        from: evolveLevel - 1,
        to: evolveLevel,
        maxHpGain: hpType.perLevel,
        evolved: true,
      },
    ])
    const member = runOf(won).members[0]
    expect(EVOLVED_DOUBLE).toBeLessThan(double.tiers[0].cooldown)
    expect(member?.cooldown).toBe(EVOLVED_DOUBLE)
    // 勝ったときは、上がった最大HP の分だけ HP も増える
    expect(member?.hp).toBe((runOf(before).members[0]?.hp ?? 0) + hpType.perLevel)
  })

  it('進化しない Lv の上がり方では evolved は false、待ちは そのまま', () => {
    const save = withCompanions([{ id: FIRST_COMPANION, exp: expAt(2) - 1 }], [FIRST_COMPANION])
    const before = patchMembers(finishingBlow(save), (m) => ({ ...m, cooldown: 2 }))
    const won = act(before, { type: 'next' }, ctx)
    expect(eventsOf(won, 'levelUp').map((e) => [e.to, e.evolved])).toEqual([[2, false]])
    expect(runOf(won).members[0]?.cooldown).toBe(2)
  })
})

describe('経験値の配り方と けいけんアップ（expRateOf）', () => {
  it('けいけんアップ がいなければ倍率 1：つれている子は全部、つれていない仲間は notTakenExpRate 倍（切り捨て）', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: LEFT_BEHIND, exp: 0 },
      ],
      [FIRST_COMPANION],
    )
    const before = finishingBlow(save)
    const monster = monsterOf(battleOf(before).monsterId)
    const won = act(before, { type: 'next' }, ctx)
    expect(gainedOf(won)).toBe(monster.exp)
    expect(expOf(won, FIRST_COMPANION)).toBe(monster.exp)
    expect(expOf(won, LEFT_BEHIND)).toBe(Math.floor(monster.exp * party.notTakenExpRate))
  })

  it('けいけんアップ をつれていれば floor(exp × rate)。つれていない仲間は その notTakenExpRate 倍', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: EXP_UP, exp: 0 },
        { id: LEFT_BEHIND, exp: 0 },
      ],
      [FIRST_COMPANION, EXP_UP],
    )
    const before = finishingBlow(save)
    const monster = monsterOf(battleOf(before).monsterId)
    const won = act(before, { type: 'next' }, ctx)
    const full = Math.floor(monster.exp * expUp.rate)
    expect(gainedOf(won)).toBe(full)
    expect(expOf(won, FIRST_COMPANION)).toBe(full)
    expect(expOf(won, EXP_UP)).toBe(full)
    expect(expOf(won, LEFT_BEHIND)).toBe(Math.floor(full * party.notTakenExpRate))
  })

  it('進化した けいけんアップ は evolvedRate', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: EXP_UP, exp: expAt(evolveLevel) },
      ],
      [FIRST_COMPANION, EXP_UP],
    )
    const before = finishingBlow(save)
    const monster = monsterOf(battleOf(before).monsterId)
    expect(gainedOf(act(before, { type: 'next' }, ctx))).toBe(
      Math.floor(monster.exp * expUp.evolvedRate),
    )
  })

  it('何匹いても、いちばん大きい倍率が1回だけ効く（かけあわせない）', () => {
    const save = withCompanions(
      [
        { id: EXP_UP, exp: 0 },
        { id: EXP_UP_2, exp: expAt(evolveLevel) },
      ],
      [EXP_UP, EXP_UP_2],
    )
    const entered = enter(save, ctx)
    expect(expRateOf(entered, runOf(entered).members, ctx)).toBe(expUp.evolvedRate)
    const before = finishingBlow(save)
    const monster = monsterOf(battleOf(before).monsterId)
    expect(gainedOf(act(before, { type: 'next' }, ctx))).toBe(
      Math.floor(monster.exp * expUp.evolvedRate),
    )
  })

  it('けいけんアップ の子が気絶していても効く', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: EXP_UP, exp: 0 },
      ],
      [FIRST_COMPANION, EXP_UP],
    )
    const before = patchMembers(finishingBlow(save), (m) => (m.id === EXP_UP ? { ...m, hp: 0 } : m))
    expect(expRateOf(before, runOf(before).members, ctx)).toBe(expUp.rate)
    const monster = monsterOf(battleOf(before).monsterId)
    const won = act(before, { type: 'next' }, ctx)
    expect(gainedOf(won)).toBe(Math.floor(monster.exp * expUp.rate))
    // 気絶していても、つれている子は全部もらう
    expect(expOf(won, EXP_UP)).toBe(Math.floor(monster.exp * expUp.rate))
  })

  it('victoryGains（次の札の見込み）は、勝った後に実際に足される経験値と上がる Lv に一致する', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: expAt(2) - 1 },
        { id: EXP_UP, exp: 0 },
      ],
      [FIRST_COMPANION, EXP_UP],
    )
    const before = finishingBlow(save)
    const monster = monsterOf(battleOf(before).monsterId)
    const gains = victoryGains(before, runOf(before).members, monster.exp, ctx)
    const won = act(before, { type: 'next' }, ctx)
    for (const g of gains) {
      expect((expOf(won, g.id) ?? 0) - (expOf(before, g.id) ?? 0)).toBe(g.exp)
      const up = won.events.find((e) => e.type === 'levelUp' && e.companionId === g.id)
      expect(up?.type === 'levelUp' ? up.to : null).toBe(g.levelTo)
    }
    // あと1で Lv2 の子は上がる
    expect(gains.find((g) => g.id === FIRST_COMPANION)?.levelTo).toBe(2)
  })

  it('つれていない けいけんアップ は効かない', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: EXP_UP, exp: 0 },
      ],
      [FIRST_COMPANION],
    )
    const entered = enter(save, ctx)
    expect(expRateOf(entered, runOf(entered).members, ctx)).toBe(1)
  })
})

describe('ちょうせんでボスに負けたときの経験値（lose）', () => {
  /** 森のボス戦（最後のステージのザコを倒しきった後）。与えたダメージを dealt にする */
  function bossBattle(save: Save, dealt: number): Save {
    const area = ctx.index.areaById.get('forest')
    const last = area?.stages.at(-1)
    if (area === undefined || last === undefined) throw new Error('森がありません')
    const lastIndex = area.stages.length - 1
    const reached: Save = {
      ...save,
      progress: { ...save.progress, reachedStage: { forest: lastIndex } },
    }
    const entered = enter(reached, ctx, 5, 'forest', lastIndex)
    const atBoss: Save = {
      ...entered,
      run: { ...runOf(entered), defeatedCount: last.zakoCount, battle: null },
    }
    const boss = act(atBoss, { type: 'advance' }, ctx)
    expect(battleOf(boss).isBoss).toBe(true)
    return { ...boss, run: { ...runOf(boss), battle: { ...battleOf(boss), damageDealt: dealt } } }
  }

  /** 全員 気絶するまでまちがえる */
  function loseBoss(save: Save): Save {
    // まちがえても与えたダメージは変わらない
    return fightUntilEnd(
      patchMembers(save, (m) => ({ ...m, hp: 1 })),
      ctx,
      false,
    )
  }

  const boss = monsterOf(ctx.index.areaById.get('forest')?.bossId ?? '')
  const dealt = 7
  /** 難易度の倍率の後の HP で割る（素の monster.hp では割らない） */
  const scaledHp = enemyStats(boss, 'challenge', BALANCE).hp
  const base = Math.floor((boss.exp * dealt * BALANCE.bossDefeatExpRate) / scaledHp)

  it('floor(monster.exp × damageDealt × bossDefeatExpRate ÷ ちょうせんの HP)', () => {
    // この例では、素の HP で割ると違う値になる（割る数の取り違えに気づけるように）
    expect(scaledHp).not.toBe(boss.hp)
    expect(Math.floor((boss.exp * dealt * BALANCE.bossDefeatExpRate) / boss.hp)).not.toBe(base)
    const save = withCompanions([{ id: FIRST_COMPANION, exp: 0 }], [FIRST_COMPANION], 'challenge')
    const lost = loseBoss(bossBattle(save, dealt))
    expect(battleOf(lost).phase).toBe('lost')
    expect(eventsOf(lost, 'expGained')).toEqual([
      { type: 'expGained', amount: base, reason: 'bossDefeat' },
    ])
    expect(expOf(lost, FIRST_COMPANION)).toBe(base)
  })

  it('今のコードでは、ボスに負けたときの経験値にも けいけんアップ の倍率が乗る（gainExp が expRateOf を掛ける）', () => {
    const save = withCompanions(
      [
        { id: FIRST_COMPANION, exp: 0 },
        { id: EXP_UP, exp: 0 },
      ],
      [FIRST_COMPANION, EXP_UP],
      'challenge',
    )
    const lost = loseBoss(bossBattle(save, dealt))
    expect(gainedOf(lost)).toBe(Math.floor(base * expUp.rate))
  })

  it('ザコに負けたときは経験値なし', () => {
    const save = withCompanions([{ id: FIRST_COMPANION, exp: 0 }], [FIRST_COMPANION], 'challenge')
    const lost = fightUntilEnd(
      patchMembers(enter(save, ctx), (m) => ({ ...m, hp: 1 })),
      ctx,
      false,
    )
    expect(battleOf(lost).phase).toBe('lost')
    expect(eventsOf(lost, 'expGained')).toEqual([])
    expect(expOf(lost, FIRST_COMPANION)).toBe(0)
  })
})

describe('setParty（いつもの顔ぶれを決める。M25 の いその指摘）', () => {
  const A = FIRST_COMPANION
  const B = LEFT_BEHIND
  const owned = () =>
    withCompanions(
      [
        { id: A, exp: 0 },
        { id: B, exp: 0 },
        { id: EXP_UP, exp: 0 },
        { id: EXP_UP_2, exp: 0 },
      ],
      [A],
    )
  it('選んだ顔ぶれを progress.party に書く（入力は書き換えない）', () => {
    const save = owned()
    const next = setParty(save, [B, A], ctx)
    expect(next.progress.party).toEqual([B, A])
    expect(save.progress.party).toEqual([A])
  })
  it('同じ顔ぶれなら同じ参照', () => {
    const save = owned()
    expect(setParty(save, [A], ctx)).toBe(save)
  })
  it('全員外す（空）は、続きの run が無ければ書く', () => {
    expect(setParty(owned(), [], ctx).progress.party).toEqual([])
  })
  it('4匹以上・重なり・仲間にいない子は、書かない', () => {
    const save = owned()
    expect(setParty(save, [A, B, EXP_UP, EXP_UP_2], ctx)).toBe(save)
    expect(setParty(save, [A, A], ctx)).toBe(save)
    expect(setParty(save, ['kumagon-forest'], ctx)).toBe(save)
  })
})
