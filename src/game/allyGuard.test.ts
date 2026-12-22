import { describe, expect, it } from 'vitest'
import { fixtureContent } from '../../tests/fixtures/content.ts'
import { battleOf, enter, runOf, veteran } from '../../tests/fixtures/play.ts'
import type { BattleState, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { guardState } from './allyGuard.ts'
import { at } from './array.ts'
import { BALANCE } from './balance.ts'
import { createGameContext } from './context.ts'
import { enemyIntent } from './enemyIntent.ts'

const cover = 'hasamin-cave'
const parry = 'mokomoko-forest'
const star = 'hamugia-factory'
const umbrella = 'zousho-library'
const fort = 'sorikuzuri-snow'
const content = fixtureContent('full')
const sample = at(content.monsters, 0)
const foe: Monster = { ...sample, id: 'test-foe', attack: 7, sweep: true, charge: undefined }
const helpers: Monster[] = [
  { ...sample, id: cover, skill: 'cover' },
  { ...sample, id: parry, skill: 'cover' },
  { ...sample, id: star, skill: 'starUp' },
  { ...sample, id: umbrella, skill: 'cover' },
  { ...sample, id: fort, skill: 'endure' },
]
const ctx = createGameContext(
  {
    ...content,
    monsters: [...content.monsters.filter((m) => !helpers.some((h) => h.id === m.id)), ...helpers],
  },
  { ...BALANCE, enemyDamageSpread: 0 },
)
function setup(ids: string[], evolved = false) {
  const exp = evolved ? at(BALANCE.expTable, BALANCE.party.evolveLevel - 1) : 0
  return enter(veteran(exp, ids), ctx)
}
function forecast(save: Save, battle: BattleState) {
  return enemyIntent(runOf(save), battle, foe, ctx.balance, save, ctx)
}
const stars = { kind: 'starUp', by: star, left: 1, power: 1, keepOnMiss: false } as const

describe('防御とみとおし', () => {
  it('旧ステージの肩代わりは軽減なし。全体攻撃も全員分を受ける', () => {
    const fresh = setup([parry, star, fort])
    const save: Save = { ...fresh, run: { ...runOf(fresh), legacySkills: true } }
    const battle = {
      ...battleOf(save),
      enemyTurns: 2,
      cover: { by: parry, left: 1 },
      prepared: stars,
      skillUsers: [fort],
    }
    const guard = guardState(save, battle, true, ctx, true)
    expect(guard.skipCover).toBe(false)
    expect(guard.reduce(60)).toBe(60)
    expect(guardState(save, battle, false, ctx).fort).toBe(false)
    expect(forecast(save, battle)).toMatchObject({
      targetIds: [parry],
      covered: true,
      low: 33,
      high: 33,
    })
  })
  it('かばうは各発を切り上げ、星の守りと重なるときは大きい軽減率だけで計算する', () => {
    const save = setup([cover, star, parry], true)
    const battle = {
      ...battleOf(save),
      enemyTurns: 2,
      cover: { by: cover, left: 2 },
      prepared: stars,
    }
    expect(guardState(save, battle, true, ctx).reduce(60)).toBe(48)
    expect(guardState(save, battle, true, ctx, true).reduce(60)).toBe(30)
    // 7 の全体攻撃は1発11。誤答なら6、正解なら9、どちらも3発分
    expect(forecast(save, battle)).toMatchObject({
      targetIds: [cover],
      covered: true,
      low: 18,
      high: 27,
    })
  })
  it('受け流しは単体だけ。全体攻撃では残して、次の単体攻撃を肩代わりする', () => {
    const save = setup([parry, star])
    const battle = { ...battleOf(save), enemyTurns: 2, cover: { by: parry, left: 1 } }
    expect(guardState(save, battle, true, ctx).skipCover).toBe(true)
    expect(forecast(save, battle)).toMatchObject({
      targetIds: [parry, star],
      covered: false,
      low: 11,
      high: 11,
    })
    const next = { ...battle, enemyTurns: 3 }
    expect(guardState(save, next, false, ctx).reduce(60)).toBe(39)
    expect(forecast(save, next)).toMatchObject({
      targetIds: [parry],
      covered: true,
      low: 5,
      high: 5,
    })
    expect(guardState(setup([parry, star], true), next, false, ctx).reduce(60)).toBe(30)
  })
  it('大きな傘の単体と全体、進化による軽減率の差、雪の砦の対象を区別する', () => {
    const save = setup([umbrella, fort])
    const evolved = setup([umbrella, fort], true)
    const battle = { ...battleOf(save), skillUsers: [umbrella] }
    expect(guardState(save, battle, false, ctx).reduce(60)).toBe(51)
    expect(guardState(save, battle, true, ctx).reduce(60)).toBe(36)
    expect(guardState(evolved, battle, false, ctx).reduce(60)).toBe(48)
    expect(guardState(evolved, battle, true, ctx).reduce(60)).toBe(30)
    const usingFort = { ...battle, skillUsers: [fort] }
    expect(guardState(save, usingFort, false, ctx).fort).toBe(true)
    expect(guardState(save, usingFort, true, ctx).fort).toBe(false)
    expect(guardState(save, battleOf(save), false, ctx).fort).toBe(false)
  })
  it('盾なら軽減を重ねず、気絶した肩代わり役がいても仲間の被害を減らさない', () => {
    const save = setup([cover, star])
    const battle = { ...battleOf(save), cover: { by: cover, left: 1 } }
    expect(
      guardState(save, { ...battle, shield: true, prepared: stars }, false, ctx, true).reduce(60),
    ).toBe(60)
    const run = runOf(save)
    const down = {
      ...save,
      run: { ...run, members: run.members.map((m) => (m.id === cover ? { ...m, hp: 0 } : m)) },
    }
    expect(forecast(down, battle)).toMatchObject({
      targetIds: [star],
      covered: false,
      low: 7,
      high: 7,
    })
  })
})
