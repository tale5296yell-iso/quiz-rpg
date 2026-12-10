// M15：ボスの ためる攻撃・まもりのたて・よびなおし・「おぼえた！」の知らせ（D1〜D4）

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  fightUntilEnd,
  fresh,
  runOf,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { GameEvent, Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import {
  isHpDanger,
  LEVEL_NOTICE_TIP,
  learnedTipId,
  markNoticeSeen,
  nextEnemyAttack,
  pendingSpellNotice,
} from './save.ts'
import { canCast } from './spells.ts'

const plain = fixtureContext('full')
/** 森のボス（攻撃力 3）に ためる攻撃を付けたコンテンツ */
const charging = (() => {
  const content = fixtureContent('full')
  return createGameContext(
    {
      ...content,
      monsters: content.monsters.map((m) =>
        m.id === 'kumagon-forest' ? { ...m, charge: true as const } : m,
      ),
    },
    BALANCE,
  )
})()
const { every, multiplier } = BALANCE.bossCharge

/** Lv10（たてを覚えている）で、ボス戦のジャンル選択まで */
function bossBattle(ctx: typeof plain, exp = 300): Save {
  return act(toBossGate(veteran(exp), ctx), { type: 'advance' }, ctx)
}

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
    expect(seen).toEqual(['3', '3', 'charge', `${3 * multiplier}!`])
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
    expect(nextEnemyAttack(save, charging)).toBe(3 * multiplier)
    const low: Save = { ...save, run: { ...runOf(save), hp: 3 * multiplier } }
    expect(isHpDanger(low, charging)).toBe(true)
    const shielded = act(low, { type: 'castSpell', spell: 'mamorinotate' }, charging)
    expect(isHpDanger(shielded, charging)).toBe(false)
  })
})

describe('まもりのたて（M15 の D2）', () => {
  it('次の敵の攻撃を1回 0 に。ためる番では消えず、つよい こうげき を防ぐ。受けた攻撃の量には数える', () => {
    let save = bossBattle(charging)
    for (let i = 0; i < every - 2; i++) save = act(miss(save, charging), { type: 'next' }, charging)
    const mpBefore = runOf(save).mp
    save = act(save, { type: 'castSpell', spell: 'mamorinotate' }, charging)
    expect(battleOf(save).shield).toBe(true)
    expect(runOf(save).mp).toBe(mpBefore - BALANCE.spells.mamorinotate.mpCost)
    expect(save.events).toEqual([{ type: 'spellCast', spell: 'mamorinotate' }])
    // ためる番：たては残る
    save = miss(save, charging)
    expect(enemyEvents(save).map((e) => e.type)).toEqual(['enemyCharge'])
    expect(battleOf(save).shield).toBe(true)
    save = act(save, { type: 'next' }, charging)
    // つよい こうげき を防ぐ
    const hp = runOf(save).hp
    const taken = runOf(save).damageTaken
    save = miss(save, charging)
    expect(enemyEvents(save)).toEqual([
      {
        type: 'enemyAttack',
        damage: 0,
        hpAfter: hp,
        fatal: false,
        charged: true,
        shielded: true,
        blocked: 3 * multiplier,
      },
    ])
    expect(runOf(save).hp).toBe(hp)
    // ノーダメージの記録は、たてで防いだ攻撃も受けたと数える（MP で買えないように）
    expect(runOf(save).damageTaken).toBe(taken + 3 * multiplier)
    expect(battleOf(save).shield).toBe(false)
  })

  it('唱えられるのは ジャンル選択のときだけ・たてが立っていないとき・Lv10 から', () => {
    const save = bossBattle(plain)
    expect(canCast(save, 'mamorinotate', plain)).toBe(true)
    const up = act(save, { type: 'castSpell', spell: 'mamorinotate' }, plain)
    expect(canCast(up, 'mamorinotate', plain)).toBe(false)
    expect(canCast(choose(save, plain), 'mamorinotate', plain)).toBe(false)
    expect(canCast(bossBattle(plain, 235), 'mamorinotate', plain)).toBe(false)
  })
})

describe('よびなおし（M15 の D1）', () => {
  it('候補を今の4つ以外から引き直し、1ターンに1回。次のターンでまた使える', () => {
    const save = bossBattle(plain, 98)
    const before = battleOf(save).genreOptions.map((o) => o.genre)
    expect(canCast(save, 'yobinaoshi', plain)).toBe(true)
    const rerolled = act(save, { type: 'castSpell', spell: 'yobinaoshi' }, plain)
    const after = battleOf(rerolled).genreOptions.map((o) => o.genre)
    expect(after).toHaveLength(before.length)
    expect(after.filter((g) => before.includes(g))).toEqual([])
    expect(runOf(rerolled).mp).toBe(runOf(save).mp - BALANCE.spells.yobinaoshi.mpCost)
    expect(rerolled.events.map((e) => e.type)).toEqual(['spellCast', 'genreOptionsRefreshed'])
    expect(canCast(rerolled, 'yobinaoshi', plain)).toBe(false)
    // 答えて次のターン
    const next = act(answerRight(choose(rerolled, plain), plain), { type: 'next' }, plain)
    expect(battleOf(next).rerolled).toBe(false)
    expect(canCast(next, 'yobinaoshi', plain)).toBe(true)
  })

  it('チュートリアル戦では唱えられない（リセットで高い Lv でも入るため。弱点の候補が消えないように）', () => {
    const save: Save = { ...enter(fresh(), plain), progress: { ...fresh().progress, exp: 300 } }
    expect(battleOf(save).isTutorial).toBe(true)
    expect(canCast(save, 'yobinaoshi', plain)).toBe(false)
    expect(canCast(save, 'mamorinotate', plain)).toBe(false)
  })
})

describe('「おぼえた！」の知らせ（M15 の D4）', () => {
  it('M15 の前に習得 Lv を越えていたプレイヤーに、呪文と上がったレベルを1回知らせる', () => {
    const save = veteran(420)
    const notice = pendingSpellNotice(save, BALANCE)
    expect(notice).toEqual({ spells: ['yobinaoshi', 'mamorinotate'], level: 11 })
    if (notice === null) throw new Error('知らせがありません')
    const seen = markNoticeSeen(save, notice)
    expect(seen.tutorial.seenTips).toEqual([
      learnedTipId('yobinaoshi'),
      learnedTipId('mamorinotate'),
      LEVEL_NOTICE_TIP,
    ])
    expect(pendingSpellNotice(seen, BALANCE)).toBeNull()
  })

  it('Lv10 まで（表の上限の内）なら、レベルの行は出さない。v0.2 までの呪文は知らせない', () => {
    expect(pendingSpellNotice(veteran(98), BALANCE)).toEqual({
      spells: ['yobinaoshi'],
      level: null,
    })
    expect(pendingSpellNotice(veteran(97), BALANCE)).toBeNull()
  })

  it('戦闘で覚えたときは印を付けるので、地図の知らせは出ない', () => {
    // 経験値 97（Lv5、Lv6 まであと 1）でザコに勝つ
    const won = fightUntilEnd(enter(veteran(97), plain), plain, true)
    expect(won.events).toContainEqual({ type: 'spellLearned', spell: 'yobinaoshi' })
    expect(won.tutorial.seenTips).toContain(learnedTipId('yobinaoshi'))
    expect(pendingSpellNotice(won, BALANCE)).toBeNull()
  })
})
