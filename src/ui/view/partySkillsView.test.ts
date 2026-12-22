// ランク2の型の、戦闘の画面の判断（M24 の D2）：れんけい の候補の札の「＋N」、ふんばり中 の札、
// 「ふんばった！」を出す子、押せない理由。演出（timeline）の スープ・起きた・ふんばった の cue。

import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  tryAct,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Monster } from '../../data/schema.ts'
import { BALANCE as REAL_BALANCE } from '../../game/balance.ts'
import { createGameContext, type GameContext } from '../../game/context.ts'
import { companionInfo, tierValue } from '../../game/party.ts'
import { canCast } from '../../game/spells.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { buildTimeline } from '../effects/timeline.ts'
import {
  battleView,
  chainBonusOf,
  enduredIds,
  preparedChipSuffix,
  preparedPlusOf,
  soupIsWorthIt,
  UI_TIP,
} from './battleView.ts'

const BALANCE = { ...REAL_BALANCE, enemyDamageSpread: 0 }
const KINOKON = 'kinokon-forest'
const MOKOMOKO = 'mokomoko-forest'
const DONGURI = 'donguri-forest'
const party = [KINOKON, MOKOMOKO, DONGURI]

function ctxWith(patches: Readonly<Record<string, Partial<Monster>>>): GameContext {
  const content = fixtureContent('full')
  return createGameContext(
    { ...content, monsters: content.monsters.map((m) => ({ ...m, ...patches[m.id] })) },
    BALANCE,
  )
}

function battleWith(c: GameContext, members: readonly string[] = party): Save {
  const save = enter(veteran(0, members), c, 4)
  const run = runOf(save)
  return {
    ...save,
    tutorial: { ...save.tutorial, seenTips: ['ui:starMeaning', 'ui:skillFirst'] },
    run: {
      ...run,
      members: run.members.map((m) => ({ ...m, cooldown: 0 })),
      battle: { ...battleOf(save), enemyHp: 999 },
    },
  }
}

function withMembers(save: Save, hp: Readonly<Record<string, number>>): Save {
  const run = runOf(save)
  return {
    ...save,
    run: { ...run, members: run.members.map((m) => ({ ...m, hp: hp[m.id] ?? m.hp })) },
  }
}

describe('れんけい の候補の札の「＋N」（計画レビュー G3）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'chain' }, [MOKOMOKO]: { favorite: 'tabemono' } })
  const cap = tierValue(BALANCE.party.skills.chain, 1).cap

  it('ためていなければ null。ためたら、その ジャンルが得意な 気絶していない子の数（上限 cap）', () => {
    const save = battleWith(c)
    const genres = [
      { genre: 'tabemono' as const },
      { genre: 'sports' as const },
      { genre: 'rika' as const },
    ]
    const asked = {
      ...save,
      run: { ...runOf(save), battle: { ...battleOf(save), genreOptions: genres } },
    }
    expect(battleView(asked, c)?.genres.map((g) => g.chainBonus)).toEqual([null, null, null])
    const used = act(asked, { type: 'useSkill', companionId: KINOKON }, c)
    expect(battleView(used, c)?.genres.map((g) => g.chainBonus)).toEqual([Math.min(2, cap), 1, 0])
    // 気絶した子は数えない
    const fainted = withMembers(used, { [MOKOMOKO]: 0 })
    expect(chainBonusOf(runOf(fainted), battleOf(fainted), 'tabemono', c)).toBe(1)
  })

  it('どの候補にも得意が合う子がいなければ、効き目が無いので押せない（理由を出す）', () => {
    const save = battleWith(c)
    const none = {
      ...save,
      run: {
        ...runOf(save),
        battle: {
          ...battleOf(save),
          genreOptions: [{ genre: 'rika' as const }, { genre: 'rekishi' as const }],
        },
      },
    }
    const m = battleView(none, c)?.members.find((x) => x.id === KINOKON)
    expect(m?.usable).toBe(false)
    expect(m?.reason).toBe(say(BATTLE.reasonNoEffect))
    expect(tryAct(none, { type: 'useSkill', companionId: KINOKON }, c)).toBe(none)
  })

  it('札の文は「連携 ＋N」（得意の ↑ と見分ける）', () => {
    expect(say(SKILL_BATTLE.chainBonus, { n: 2 })).toBe('{連携|れんけい} ＋2')
  })
})

describe('ふんばり の札・理由・「ふんばった！」', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'endure' }, [DONGURI]: { skill: 'hearth' } })

  it('押せない理由を出す（だれも倒れそうにない・気絶した子がいない）', () => {
    const v = battleView(battleWith(c), c)
    expect(v?.members.find((m) => m.id === KINOKON)?.reason).toBe(say(SKILL_BATTLE.reasonSafe))
    expect(v?.members.find((m) => m.id === DONGURI)?.reason).toBe(
      say(SKILL_BATTLE.reasonNoneFainted),
    )
  })

  it('ふんばり が効いているターンは、気絶していない全員が「ふんばり中」。HP 0 になるはずの子に「ふんばった！」の cue', () => {
    const low = withMembers(battleWith(c, [KINOKON, MOKOMOKO]), { [KINOKON]: 1, [MOKOMOKO]: 1 })
    const used = act(low, { type: 'useSkill', companionId: KINOKON }, c)
    expect(battleView(used, c)?.members.map((m) => m.state)).toEqual(['enduring', 'enduring'])
    const asked = choose(used, c)
    const hit = answerWrong(asked, c)
    const attack = hit.events.find((e) => e.type === 'enemyAttack')
    if (attack?.type !== 'enemyAttack') throw new Error('敵の攻撃がない')
    const ids = enduredIds(battleOf(asked), runOf(asked).members, attack.hits, c)
    expect(ids.length).toBeGreaterThan(0)
    expect(ids).toEqual(attack.hits.map((h) => h.targetId))
    expect(enduredIds(null, runOf(asked).members, attack.hits, c)).toEqual([])
    const cues = buildTimeline(asked, hit, c)
    expect(cues.filter((q) => q.kind === 'endured')).toHaveLength(ids.length)
    expect(cues.some((q) => q.kind === 'fainted')).toBe(false)
  })
})

describe('「ふんばった！」は、ふんばり が無ければ HP 0 になった子だけ', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'endure' } })
  it('HP 3 の子が 2 受けて 1 で残っても出さない。3 受けて 1 で残ったら出す', () => {
    const low = withMembers(battleWith(c, [KINOKON, MOKOMOKO]), { [KINOKON]: 1 })
    const battle = battleOf(act(low, { type: 'useSkill', companionId: KINOKON }, c))
    const before = [{ id: MOKOMOKO, hp: 3 }]
    expect(enduredIds(battle, before, [{ targetId: MOKOMOKO, damage: 2, hpAfter: 1 }], c)).toEqual(
      [],
    )
    expect(enduredIds(battle, before, [{ targetId: MOKOMOKO, damage: 3, hpAfter: 1 }], c)).toEqual([
      MOKOMOKO,
    ])
  })

  it('2匹目の ふんばり は「もう ふんばって いる」で押せない', () => {
    const two = ctxWith({ [KINOKON]: { skill: 'endure' }, [MOKOMOKO]: { skill: 'endure' } })
    const low = withMembers(battleWith(two, [KINOKON, MOKOMOKO]), { [KINOKON]: 1, [MOKOMOKO]: 1 })
    const used = act(low, { type: 'useSkill', companionId: KINOKON }, two)
    expect(battleView(used, two)?.members.find((m) => m.id === MOKOMOKO)?.reason).toBe(
      say(SKILL_BATTLE.reasonEnduring),
    )
  })
})

describe('あったか スープ の はじめての案内（効き目が大きいときだけ）', () => {
  const c = ctxWith({})
  const learnedWith = (hp: number): Save => {
    const base = battleWith(c)
    return withMembers(
      {
        ...base,
        progress: { ...base.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e'] },
        // みやぶる の案内は先に出るので、見た後にする
        tutorial: {
          ...base.tutorial,
          seenTips: [...base.tutorial.seenTips, UI_TIP.spellHint('miyaburu')],
        },
      },
      { [DONGURI]: hp },
    )
  }
  const max = companionInfo(learnedWith(1), DONGURI, c)?.maxHp ?? 0

  it('少し減っただけなら出さない（押すことは できる）。最大の半分以下なら出す', () => {
    const little = learnedWith(max - 1)
    expect(canCast(little, 'attakasupu', c)).toBe(true)
    expect(soupIsWorthIt(little, c)).toBe(false)
    expect(battleView(little, c)?.bubble?.id).not.toBe('spellHintAttakasupu')
    const half = learnedWith(Math.floor(max / 2))
    expect(soupIsWorthIt(half, c)).toBe(true)
    expect(battleView(half, c)?.bubble?.id).toBe('spellHintAttakasupu')
  })
})

describe('いろりばた・あったか スープ の cue', () => {
  it('いろりばた：起きた子ごとに「起きあがった！」。HP は起きた後の値', () => {
    const c = ctxWith({ [KINOKON]: { skill: 'hearth' } })
    const save = withMembers(battleWith(c), { [MOKOMOKO]: 0 })
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    const cues = buildTimeline(save, used, c)
    const revived = cues.filter((q) => q.kind === 'revived')
    expect(revived).toHaveLength(1)
    const hp = runOf(used).members.find((m) => m.id === MOKOMOKO)?.hp ?? 0
    expect(hp).toBeGreaterThan(0)
    expect(revived[0]?.members.find((m) => m.id === MOKOMOKO)?.hp).toBe(hp)
  })

  it('スープ：回復した子と量を出す', () => {
    const c = ctxWith({})
    const base = battleWith(c)
    const learned: Save = {
      ...base,
      progress: { ...base.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e'] },
    }
    const hurt = withMembers(learned, { [DONGURI]: 1 })
    const cast = act(hurt, { type: 'castSpell', spell: 'attakasupu' }, c)
    const max = companionInfo(cast, DONGURI, c)?.maxHp ?? 0
    const cues = buildTimeline(hurt, cast, c)
    expect(cues.map((q) => q.kind)).toEqual(['soup'])
    expect(cues[0]?.amount).toBe(max - 1)
    expect(cues[0]?.members.find((m) => m.id === DONGURI)?.hp).toBe(max)
  })
})

describe('おおにぎわい の ため の札の「＋N」（M25 の D2）', () => {
  const c = ctxWith({ [KINOKON]: { skill: 'oonigiwai' } })

  it('ためたら今の上乗せ。ほかの ため・ため なしは null', () => {
    const save = battleWith(c)
    expect(preparedPlusOf(battleView(save, c)?.prepared)).toBeNull()
    const used = act(save, { type: 'useSkill', companionId: KINOKON }, c)
    expect(preparedPlusOf(battleView(used, c)?.prepared)).toBe(1)
    expect(preparedPlusOf({ kind: 'double', power: 2 })).toBeNull()
  })

  it('札の後ろ：おおにぎわい は「＋N」だけ、ほかは残り2回以上で「あと n回」', () => {
    expect(preparedChipSuffix(3, 2)).toBe(` ${say(SKILL_BATTLE.preparedPlus, { n: '2' })}`)
    expect(preparedChipSuffix(2, null)).toBe(` ${say(BATTLE.preparedLeft, { n: '2' })}`)
    expect(preparedChipSuffix(1, null)).toBe('')
  })
})

describe('サービス もんだい の cue と はじめての案内（M25 の D3）', () => {
  const c = ctxWith({})
  const learned = (stars: readonly (1 | 2 | 3 | 4 | 5)[]): Save => {
    const base = battleWith(c)
    const run = runOf(base)
    const battle = battleOf(base)
    return {
      ...base,
      progress: { ...base.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f'] },
      tutorial: {
        ...base.tutorial,
        seenTips: [...base.tutorial.seenTips, UI_TIP.spellHint('miyaburu')],
      },
      run: {
        ...run,
        battle: {
          ...battle,
          genreOptions: stars.map((s, i) => ({
            genre: (['rika', 'chiri', 'rekishi', 'kotoba'] as const)[i] ?? 'rika',
            stars: s,
          })),
        },
      },
    }
  }

  it('使うと「サービス もんだい！」の cue を1つ出す', () => {
    const save = learned([3, 2, 4, 5])
    const cast = act(save, { type: 'castSpell', spell: 'saabisu' }, c)
    const cues = buildTimeline(save, cast, c)
    expect(cues.map((q) => q.kind)).toEqual(['saabisu'])
    expect(cues[0]?.text).toBe(say(SKILL_BATTLE.saabisu))
  })

  it('簡単な候補（★1）があれば案内しない。いちばん低い★が hintMinStars 以上なら案内する', () => {
    const easy = learned([1, 3, 4, 5])
    expect(canCast(easy, 'saabisu', c)).toBe(true)
    expect(battleView(easy, c)?.bubble?.id).not.toBe('spellHintSaabisu')
    const hard = learned([2, 3, 4, 5])
    expect(BALANCE.spells.saabisu.hintMinStars).toBe(2)
    expect(battleView(hard, c)?.bubble?.id).toBe('spellHintSaabisu')
  })
})
