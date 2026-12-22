import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  fightUntilEnd,
  runOf,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import type { Save } from '../data/saveSchema.ts'
import { BALANCE } from './balance.ts'
import {
  attackDamage,
  attackForTurn,
  attackPercent,
  partyAttack,
  retryBoostActive,
  retryBoostNext,
} from './damage.ts'
import { lossStreakOf, setDifficulty } from './save.ts'

const ctx = fixtureContext('full')
const base = { stars: 5, weakness: false, resisted: false, prepared: null }
const one = { ...base, level: 27, favorite: false }
const party = [1, 27, 60].map((level, i) => ({ id: String(i), level, favorite: false }))

describe('仲間ごとの攻撃倍率', () => {
  it('上限までの成長表。Lv1は等倍、Lv10からは10レベルごとに2倍', () => {
    expect(BALANCE.party.attackPercents).toHaveLength(BALANCE.expTable.length)
    expect(
      [1, 10, 20, 24, 25, 26, 27, 30, 40, 50, 60].map((level) => attackPercent(level, BALANCE)),
    ).toEqual([100, 200, 400, 528, 566, 606, 650, 800, 1600, 3200, 6400])
  })
  it('それぞれのLvで四捨五入する。攻撃順を替えても合計は同じ', () => {
    const hit = partyAttack({ ...base, stars: 3, attackers: party }, BALANCE)
    expect(hit.hits.map((h) => h.damage)).toEqual([3, 20, 192])
    expect(hit.total).toBe(215)
    expect(partyAttack({ ...base, stars: 3, attackers: party.toReversed() }, BALANCE).total).toBe(
      hit.total,
    )
  })
  it('Lvと再挑戦を合わせて1回丸める。倍率技だけはその後に掛ける', () => {
    expect(attackDamage(one, BALANCE)).toBe(33)
    expect(attackDamage({ ...one, retryBoost: true }, BALANCE)).toBe(44)
    expect(attackDamage({ ...one, prepared: { kind: 'double', power: 2 } }, BALANCE)).toBe(66)
    expect(
      attackDamage({ ...one, weakness: true, prepared: { kind: 'double', power: 3 } }, BALANCE),
    ).toBe(195)
    expect(
      attackDamage(
        { ...one, level: 50, weakness: true, prepared: { kind: 'double', power: 3 } },
        BALANCE,
      ),
    ).toBe(960)
    expect(attackDamage({ ...one, level: 27, stars: 1, weakness: true }, BALANCE)).toBe(13)
    expect(attackDamage({ ...one, prepared: { kind: 'starUp', power: 2 } }, BALANCE)).toBe(33)
  })
  it('敵の得意で0になった攻撃は再戦でも0。加算技は0にも足してから倍率を適用', () => {
    const resisted = { ...one, stars: 1, resisted: true, retryBoost: true }
    expect(attackDamage(resisted, BALANCE)).toBe(0)
    for (const kind of ['plus', 'oonigiwai'] as const) {
      expect(attackDamage({ ...resisted, prepared: { kind, power: 1 } }, BALANCE)).toBe(9)
    }
    const hit = partyAttack(
      {
        ...base,
        stars: 1,
        resisted: true,
        attackers: [
          { id: 'a', level: 27, favorite: true },
          { id: 'b', level: 60, favorite: false },
        ],
        prepared: { kind: 'chain', power: 2 },
      },
      BALANCE,
    )
    expect(hit.hits.map((h) => h.damage)).toEqual([13, 64])
  })
  it('現在の顔ぶれで計算し、気絶した仲間は含めない。とどめの余剰は敵への累積に足さない', () => {
    const s = enter(veteran(55510, ['kinokon-forest', 'mokomoko-forest']), ctx)
    const run = runOf(s)
    const save: Save = {
      ...s,
      run: { ...run, members: run.members.map((m, i) => (i === 1 ? { ...m, hp: 0 } : m)) },
    }
    const q = choose(save, ctx)
    const current = battleOf(q).current
    if (!current) throw new Error('問題がありません')
    const edited: Save = {
      ...q,
      run: {
        ...runOf(q),
        battle: {
          ...battleOf(q),
          enemyHp: 1,
          current: { ...current, question: { ...current.question, stars: 5 } },
        },
      },
    }
    const hit = answerRight(edited, ctx)
    const event = hit.events.find((e) => e.type === 'playerAttack')
    expect(event?.hits).toHaveLength(1)
    expect(event?.hits[0]?.by).toBe('kinokon-forest')
    expect(event?.damage).toBeGreaterThanOrEqual(4 * 64)
    expect(battleOf(hit).damageDealt).toBe(1)
    expect(battleOf(hit).enemyHp).toBe(0)
  })
})

function retry(save: Save): Save {
  return act(act(save, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx)
}

function fatalMiss(save: Save): Save {
  const run = runOf(save)
  const weak = { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp: 1 })) } }
  return answerWrong(choose(weak, ctx), ctx)
}

describe('ぬしを倒すまでの連敗救済', () => {
  const gate = toBossGate(veteran(4670), ctx)
  const first = act(setDifficulty(gate, 'normal'), { type: 'advance' }, ctx)
  const once = act(fatalMiss(first), { type: 'next' }, ctx)
  const second = retry(once)
  const missed = fatalMiss(second)
  const twice = act(missed, { type: 'next' }, ctx)
  const third = retry(twice)
  it('2敗目は［次へ］で確定し、直行再戦の3回目から強化。3敗しても重ならない', () => {
    for (const s of [first, once, second, missed, twice])
      expect(retryBoostActive(s, BALANCE)).toBe(false)
    expect(lossStreakOf(missed, 'forest').boss).toBe(1)
    expect(retryBoostNext(once, BALANCE)).toBe(false)
    expect(lossStreakOf(twice, 'forest').boss).toBe(2)
    expect(retryBoostNext(twice, BALANCE)).toBe(true)
    const fourth = retry(act(fatalMiss(third), { type: 'next' }, ctx))
    const estimate = (s: Save) => attackForTurn(s, ctx)({ ...base, genre: 'sansu' }).total
    expect(estimate(second)).toBe(33)
    expect(estimate(third)).toBe(44)
    expect(estimate(fourth)).toBe(44)
    expect(battleOf(fatalMiss(third)).damageDealt).toBe(0)
  })
  it('のんびりでの2敗も含める。次戦の見込みと正解時の一撃、敗北経験値が一致する', () => {
    const relaxed = act(gate, { type: 'advance' }, ctx)
    const lost = act(fatalMiss(relaxed), { type: 'next' }, ctx)
    const lostAgain = act(fatalMiss(retry(lost)), { type: 'next' }, ctx)
    expect(retryBoostNext(lostAgain, BALANCE)).toBe(false)
    const changed = setDifficulty(lostAgain, 'normal')
    expect(retryBoostNext(changed, BALANCE)).toBe(true)
    const start = retry(changed)
    const battle = battleOf(start)
    const boss = ctx.index.monsterById.get(battle.monsterId)
    if (!boss) throw new Error('ぬしがいません')
    const question = choose(start, ctx)
    const current = battleOf(question).current
    if (!current) throw new Error('問題がありません')
    const genre = 'sports'
    const fixed: Save = {
      ...question,
      run: {
        ...runOf(question),
        battle: {
          ...battleOf(question),
          current: { ...current, question: { ...current.question, genre, stars: 3 } },
        },
      },
    }
    const estimate = attackForTurn(
      start,
      ctx,
    )({ genre, stars: 3, weakness: boss.weakness === genre, resisted: boss.favorite === genre })
    const hit = answerRight(fixed, ctx)
    expect(hit.events.find((e) => e.type === 'playerAttack')).toMatchObject({
      damage: estimate.total,
      hits: estimate.hits,
    })
    const defeat = act(fatalMiss(act(hit, { type: 'next' }, ctx)), { type: 'next' }, ctx)
    expect(defeat.events.find((e) => e.type === 'expGained')).toMatchObject({
      amount: Math.floor((boss.exp * estimate.total) / battle.enemyHp),
      reason: 'bossDefeat',
    })
  })
  it('再開時に保存から導出する。戦闘中の難易度変更は次の戦闘から反映', () => {
    const resumed = setDifficulty(structuredClone(third), 'relaxed')
    expect(retryBoostActive(resumed, BALANCE)).toBe(true)
    const lost = act(fatalMiss(resumed), { type: 'next' }, ctx)
    expect(retryBoostNext(lost, BALANCE)).toBe(false)
    expect(retryBoostActive(retry(lost), BALANCE)).toBe(false)
    expect(retryBoostActive(retry(setDifficulty(lost, 'challenge')), BALANCE)).toBe(true)
  })
  it('ステージをやり直しても敗数を保持。ぬし以外の敵には効かない', () => {
    const reset = act(twice, { type: 'restartStage' }, ctx)
    const mob = act(reset, { type: 'advance' }, ctx)
    expect(battleOf(mob).isBoss).toBe(false)
    expect(retryBoostActive(mob, BALANCE)).toBe(false)
    expect(lossStreakOf(act(mob, { type: 'exit' }, ctx), 'forest').boss).toBe(2)
  })
  it('勝利で終了。再訪時は同じぬしに2敗しても強化しない', () => {
    const won = fightUntilEnd(third, ctx, true)
    expect(battleOf(won).phase).toBe('won')
    expect(lossStreakOf(won, 'forest').boss).toBe(0)
    const revisit = { ...third, progress: { ...third.progress, clearedAreaIds: ['forest'] } }
    expect(retryBoostActive(revisit, BALANCE)).toBe(false)
  })
})
