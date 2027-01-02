import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  fightUntilEnd,
  runOf,
  toBossGate,
  veteran,
} from '../../tests/fixtures/play.ts'
import { type Save, SaveSchema } from '../data/saveSchema.ts'
import { breakCharge } from './bossBreak.ts'
import { attackForTurn, boostAttack } from './damage.ts'
import { repairSave } from './repair.ts'
import { setDifficulty } from './save.ts'
import type { Difficulty, GenreId, Stars } from './types.ts'

const ctx = fixtureContext('full')
const gate = toBossGate(veteran(300, [FIRST_COMPANION, 'mokomoko-forest']), ctx)
const boss = (difficulty: Difficulty) =>
  act(setDifficulty(gate, difficulty), { type: 'advance' }, ctx)
const charge = (save: Save) => breakCharge(runOf(save), ctx.balance)
const next = (save: Save) => act(save, { type: 'next' }, ctx)
const resume = (save: Save) =>
  repairSave(SaveSchema.parse(JSON.parse(JSON.stringify(save))), ctx).save

/** 札だけを固定。実際の★は既出の問題を避ける出題処理に任せる。森のぬしの弱点は食べ物。 */
function ask(save: Save, genre: GenreId, stars: Stars) {
  const battle = { ...battleOf(save), genreOptions: [{ genre, stars }] }
  return choose({ ...save, run: { ...runOf(save), battle } }, ctx, genre)
}

function attack(save: Save) {
  const event = save.events.find((e) => e.type === 'playerAttack')
  if (!event) throw new Error('仲間の攻撃がありません')
  return event
}

/** 弱点でも敵の得意でもない問題で、スキル込み・ブレイク前のダメージを求める。 */
function baseDamage(save: Save) {
  const q = battleOf(save).current?.question
  if (!q) throw new Error('出題中ではありません')
  return attackForTurn(save, ctx)({ ...q, weakness: false, resisted: false }).total
}

describe('ぬし戦のブレイク', () => {
  it('のんびりのぬし戦、ふつうの道中、フィールドではたまらない', () => {
    expect(charge(gate)).toBe(0)
    const road = enter(setDifficulty(veteran(), 'normal'), ctx)
    expect(charge(answerRight(choose(road, ctx), ctx))).toBe(0)
    const relaxed = setDifficulty(boss('relaxed'), 'challenge')
    expect(charge(answerRight(ask(relaxed, 'tabemono', 4), ctx))).toBe(0)
  })

  it('★4以上と弱点が重なっても2。抽選が★4でも出題が★3なら1。上限を超えない', () => {
    const weak = answerRight(ask(boss('normal'), 'tabemono', 5), ctx)
    expect(charge(weak)).toBe(2)
    const first = answerRight(ask(boss('normal'), 'eigo', 4), ctx)
    expect(charge(first)).toBe(2)
    const second = ask(next(first), 'eigo', 4)
    expect(battleOf(second).current).toMatchObject({ drawnStars: 4, question: { stars: 3 } })
    const regular = answerRight(second, ctx)
    expect(charge(regular)).toBe(3)
    const high = answerRight(ask(next(regular), 'rika', 5), ctx)
    expect(charge(high)).toBe(5)
    const full = answerRight(ask(next(high), 'tabemono', 2), ctx)
    expect(charge(full)).toBe(6)
  })

  it('再挑戦では前の戦闘の正解を数えず、最初の問題を出しても0', () => {
    const hit = next(answerRight(ask(boss('normal'), 'eigo', 4), ctx))
    const lost = fightUntilEnd(hit, ctx, false)
    const retry = act(act(lost, { type: 'retryBoss' }, ctx), { type: 'advance' }, ctx)
    expect(runOf(retry).stageAnswers).toEqual(runOf(lost).stageAnswers)
    expect(charge(retry)).toBe(0)
    expect(charge(choose(retry, ctx))).toBe(0)
  })

  it.each(['normal', 'challenge'] as const)(
    '%s は満タンの次の正解だけ強化し、中断後も同じ',
    (difficulty) => {
      const start = setDifficulty(boss(difficulty), 'relaxed')
      expect(runOf(start).stageAnswers.length).toBeGreaterThan(0)
      expect(charge(start)).toBe(0)
      const first = ask(start, 'eigo', 4)
      expect(charge(first)).toBe(0)
      const hit = answerRight(first, ctx)
      const miss = answerWrong(ask(next(hit), 'chiri', 5), ctx)
      expect(charge(miss)).toBe(2)
      const weak = answerRight(ask(next(miss), 'tabemono', 2), ctx)
      expect(charge(weak)).toBe(4)
      const last = ask(next(weak), 'rika', 4)
      const full = answerRight(last, ctx)
      expect(attack(full).damage).toBe(baseDamage(last))
      expect(charge(full)).toBe(ctx.balance.bossBreak.limit)
      const wrong = answerWrong(ask(next(resume(full)), 'eigo', 3), ctx)
      expect(charge(wrong)).toBe(ctx.balance.bossBreak.limit)
      expect(battleOf(wrong).enemyHp).toBe(battleOf(full).enemyHp)

      const prepared = act(next(wrong), { type: 'useSkill', companionId: FIRST_COMPANION }, ctx)
      const ready = ask(prepared, 'sports', 3)
      const resumed = resume(ready)
      expect(charge(resumed)).toBe(ctx.balance.bossBreak.limit)
      const result = answerRight(resumed, ctx)
      expect(result).toEqual(answerRight(ready, ctx))
      const damage = Math.round(baseDamage(ready) * ctx.balance.bossBreak.multiplier)
      const enemyHp = battleOf(ready).enemyHp - damage
      expect(attack(result)).toMatchObject({ kind: 'double', damage, enemyHpAfter: enemyHp })
      expect(attack(result).hits.reduce((n, h) => n + h.damage, 0)).toBe(damage)
      expect(battleOf(result)).toMatchObject({
        enemyHp,
        damageDealt: battleOf(ready).damageDealt + damage,
      })
      expect(charge(result)).toBe(0)
      const after = ask(next(result), 'eigo', 2)
      const regular = answerRight(after, ctx)
      expect(charge(regular)).toBe(1)
      expect(attack(regular).damage).toBe(baseDamage(after))
    },
  )
})

it('全員の攻撃が0でもブレイク時だけ1ダメージを保証する', () => {
  const zero = { total: 0, hits: ['a', 'b', 'c'].map((by) => ({ by, damage: 0, favorite: false })) }
  expect(boostAttack(zero, 1.3)).toEqual(zero)
  const hit = boostAttack(zero, ctx.balance.bossBreak.multiplier, true)
  expect(hit.total).toBe(1)
  expect(hit.hits.map((h) => h.damage)).toEqual([1, 0, 0])
})

it('倍率の小数誤差で半端な1ダメージを失わない', () => {
  const hit = boostAttack(
    { hits: [{ by: 'a', favorite: false, damage: 50 }], total: 50 },
    1.15,
    true,
  )
  expect(hit.total).toBe(58)
})
