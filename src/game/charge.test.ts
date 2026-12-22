// M15：ボスの ためる攻撃・まもりのたて・よびなおし（D1・D2）。M19：MP をクールタイムに、覚えるのは ぬしの数で

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  fresh,
  runOf,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { GameEvent, Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { isHpDanger, nextEnemyAttack } from './save.ts'
import { canCast } from './spells.ts'

const plain = fixtureContext('full')
/** 森のボス（のんびりの反撃 5）に ためる攻撃を付けたコンテンツ（敵の攻撃の ゆれは 0） */
const charging = (() => {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) =>
        m.id === 'kumagon-forest' ? { ...m, charge: true as const } : m,
      ),
    },
    // ゆれを外して、量を決まった値で確かめる
    { ...BALANCE, enemyDamageSpread: 0 },
  )
})()
const { every, multiplier } = BALANCE.bossCharge
const attack = BALANCE.bossStats['kumagon-forest'].attack.relaxed

/** 倒した ぬし の数（clears。1 で まもりのたて、3 で よびなおし を覚えている）で、ボス戦のジャンル選択まで */
function bossBattle(ctx: typeof plain, clears = 3): Save {
  const v = veteran(300)
  const save: Save = {
    ...v,
    progress: { ...v.progress, clearedAreaIds: ['a', 'b', 'c'].slice(0, clears) },
  }
  return act(toBossGate(save, ctx), { type: 'advance' }, ctx)
}

const hpOf = (save: Save) => runOf(save).members.find((m) => m.id === FIRST_COMPANION)?.hp ?? -1

/** ジャンルを選んで まちがえる（相手の番が来る）。結果表示のまま返す */
function miss(save: Save, ctx: typeof plain): Save {
  return answerWrong(choose(save, ctx), ctx)
}

const enemyEvents = (save: Save) =>
  save.events.filter(
    (e): e is Extract<GameEvent, { type: 'enemyAttack' | 'enemyCharge' }> =>
      e.type === 'enemyAttack' || e.type === 'enemyCharge',
  )

describe('ボスの ためる攻撃（M15 の D2）', () => {
  it(`${every}回ごとに1回ためて（攻撃しない）、次の番に 攻撃力 × ${multiplier}`, () => {
    let save = bossBattle(charging)
    const seen: string[] = []
    for (let i = 0; i < every; i++) {
      save = miss(save, charging)
      const [e] = enemyEvents(save)
      seen.push(
        e === undefined
          ? '-'
          : e.type === 'enemyCharge'
            ? 'charge'
            : `${e.damage}${e.charged ? '!' : ''}`,
      )
      if (i === every - 2) expect(battleOf(save).charging).toBe(true)
      save = act(save, { type: 'next' }, charging)
    }
    expect(seen).toEqual([String(attack), String(attack), 'charge', `${attack * multiplier}!`])
    expect(battleOf(save).charging).toBe(false)
    expect(battleOf(save).enemyTurns).toBe(every)
  })

  it('charge の付いていないボス（森）は ためない', () => {
    let save = bossBattle(plain)
    for (let i = 0; i < every; i++) {
      save = miss(save, plain)
      expect(enemyEvents(save).map((e) => e.type)).toEqual(['enemyAttack'])
      save = act(save, { type: 'next' }, plain)
    }
  })

  it('ためているときの危険の判断は つよい こうげき の量。たてが立っていれば危なくない', () => {
    let save = bossBattle(charging)
    for (let i = 0; i < every - 1; i++) save = act(miss(save, charging), { type: 'next' }, charging)
    expect(battleOf(save).charging).toBe(true)
    expect(nextEnemyAttack(save, charging)?.perHit).toBe(attack * multiplier)
    const low: Save = {
      ...save,
      run: {
        ...runOf(save),
        members: runOf(save).members.map((m) => ({ ...m, hp: attack * multiplier })),
      },
    }
    expect(isHpDanger(low, charging)).toBe(true)
    const shielded = act(low, { type: 'castSpell', spell: 'mamorinotate' }, charging)
    expect(isHpDanger(shielded, charging)).toBe(false)
  })
})

describe('まもりのたて（M15 の D2）', () => {
  it('次の敵の攻撃を1回 0 に。ためる番では消えず、つよい こうげき を防ぐ。受けた攻撃の量には数える', () => {
    let save = bossBattle(charging)
    for (let i = 0; i < every - 2; i++) save = act(miss(save, charging), { type: 'next' }, charging)
    save = act(save, { type: 'castSpell', spell: 'mamorinotate' }, charging)
    expect(battleOf(save).shield).toBe(true)
    expect(runOf(save).spellCooldowns.mamorinotate).toBe(BALANCE.spells.mamorinotate.cooldown)
    expect(save.events).toEqual([{ type: 'spellCast', spell: 'mamorinotate' }])
    // ためる番：たては残る
    save = miss(save, charging)
    expect(enemyEvents(save).map((e) => e.type)).toEqual(['enemyCharge'])
    expect(battleOf(save).shield).toBe(true)
    save = act(save, { type: 'next' }, charging)
    // つよい こうげき を防ぐ
    const hp = hpOf(save)
    const taken = runOf(save).damageTaken
    save = miss(save, charging)
    expect(enemyEvents(save)).toEqual([
      {
        type: 'enemyAttack',
        hits: [{ targetId: FIRST_COMPANION, damage: 0, hpAfter: hp, fainted: false }],
        sweep: false,
        covered: false,
        damage: 0,
        fatal: false,
        charged: true,
        shielded: true,
        blocked: attack * multiplier,
      },
    ])
    expect(hpOf(save)).toBe(hp)
    // ノーダメージの記録は、たてで防いだ攻撃も受けたと数える（スキルで買えないように）
    expect(runOf(save).damageTaken).toBe(taken + attack * multiplier)
    expect(battleOf(save).shield).toBe(false)
  })

  it('使えるのは ジャンル選択のときだけ・たてが立っていないとき・森の ぬし を倒してから', () => {
    const save = bossBattle(plain)
    expect(canCast(save, 'mamorinotate', plain)).toBe(true)
    const up = act(save, { type: 'castSpell', spell: 'mamorinotate' }, plain)
    expect(canCast(up, 'mamorinotate', plain)).toBe(false)
    expect(canCast(choose(save, plain), 'mamorinotate', plain)).toBe(false)
    expect(canCast(bossBattle(plain, 0), 'mamorinotate', plain)).toBe(false)
  })
})

describe('よびなおし（M15 の D1）', () => {
  it('候補を今の4つ以外から引き直し、1ターンに1回。次のターンでまた使える', () => {
    const save = bossBattle(plain)
    const before = battleOf(save).genreOptions.map((o) => o.genre)
    expect(canCast(save, 'yobinaoshi', plain)).toBe(true)
    const rerolled = act(save, { type: 'castSpell', spell: 'yobinaoshi' }, plain)
    const after = battleOf(rerolled).genreOptions.map((o) => o.genre)
    expect(after).toHaveLength(before.length)
    expect(after.filter((g) => before.includes(g))).toEqual([])
    expect(runOf(rerolled).spellCooldowns.yobinaoshi).toBe(BALANCE.spells.yobinaoshi.cooldown)
    expect(rerolled.events.map((e) => e.type)).toEqual(['spellCast', 'genreOptionsRefreshed'])
    expect(canCast(rerolled, 'yobinaoshi', plain)).toBe(false)
    // 答えて次のターン：1ターン1回の印は消えるが、クールタイムを待つ
    const next = act(answerRight(choose(rerolled, plain), plain), { type: 'next' }, plain)
    expect(battleOf(next).rerolled).toBe(false)
    const waited: Save = { ...next, run: { ...runOf(next), spellCooldowns: {} } }
    expect(canCast(waited, 'yobinaoshi', plain)).toBe(true)
  })

  it('知恵比べ（チュートリアル戦）では使えない（弱点の候補が消えないように）', () => {
    const entered = enter(fresh(), plain)
    const save: Save = {
      ...entered,
      progress: { ...entered.progress, clearedAreaIds: ['a', 'b', 'c'] },
    }
    expect(battleOf(save).isTutorial).toBe(true)
    expect(canCast(save, 'yobinaoshi', plain)).toBe(false)
    expect(canCast(save, 'mamorinotate', plain)).toBe(false)
  })
})
