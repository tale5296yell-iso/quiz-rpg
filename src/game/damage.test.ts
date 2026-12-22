import { describe, expect, it } from 'vitest'
import { BALANCE } from './balance.ts'
import { attackDamage, attackKindOf, chainBonus, partyAttack } from './damage.ts'

const hit = (
  stars: number,
  opts: Partial<{
    weakness: boolean
    favorite: boolean
    resisted: boolean
    prepared: { kind: 'double' | 'starUp' | 'plus'; power: number } | null
  }> = {},
) =>
  attackDamage(
    {
      stars,
      level: 1,
      weakness: opts.weakness ?? false,
      favorite: opts.favorite ?? false,
      resisted: opts.resisted ?? false,
      prepared: opts.prepared ?? null,
    },
    BALANCE,
  )

describe('attackDamage（design.md 4.4、M19 の D8）', () => {
  it('通常：★ × 弱点倍率', () => {
    expect(hit(3)).toBe(3)
    expect(hit(3, { weakness: true })).toBe(6)
  })

  it('得意が合えば ＋1（弱点の倍の後に足す）、敵の得意なら −1（下限 0）', () => {
    expect(hit(2, { favorite: true })).toBe(3)
    expect(hit(2, { weakness: true, favorite: true })).toBe(5)
    expect(hit(2, { resisted: true })).toBe(1)
    expect(hit(1, { resisted: true })).toBe(0)
    // 仲間の得意と敵の得意が同じジャンルなら、打ち消し合う
    expect(hit(2, { favorite: true, resisted: true })).toBe(2)
  })

  it('2ばい：式 (1) の全体を power 倍（ぬし の なんどでも も同じ形）', () => {
    expect(hit(3, { prepared: { kind: 'double', power: 2 } })).toBe(6)
    expect(hit(3, { weakness: true, favorite: true, prepared: { kind: 'double', power: 2 } })).toBe(
      14,
    )
    expect(hit(1, { resisted: true, prepared: { kind: 'double', power: 2 } })).toBe(0)
  })

  it('ほしあげ：★ を ＋power で数える（★5 まで）', () => {
    expect(hit(2, { prepared: { kind: 'starUp', power: 1 } })).toBe(3)
    expect(hit(2, { weakness: true, prepared: { kind: 'starUp', power: 1 } })).toBe(6)
    expect(hit(5, { prepared: { kind: 'starUp', power: 1 } })).toBe(5)
  })
})

describe('みのりの うた（plus。M23 の D2）', () => {
  it('弱点の倍率と敵の得意の引き算の後に ＋power。0 になった攻撃にも足す', () => {
    expect(hit(3, { prepared: { kind: 'plus', power: 1 } })).toBe(4)
    expect(hit(3, { weakness: true, prepared: { kind: 'plus', power: 1 } })).toBe(7)
    expect(hit(1, { resisted: true, prepared: { kind: 'plus', power: 1 } })).toBe(1)
  })

  it('仲間1匹ずつに足す（3匹なら合計 ＋3）', () => {
    const attackers = ['a', 'b', 'c'].map((id) => ({ id, level: 1, favorite: false }))
    const base = partyAttack(
      { stars: 2, weakness: false, resisted: false, prepared: null, attackers },
      BALANCE,
    )
    const plus = partyAttack(
      {
        stars: 2,
        weakness: false,
        resisted: false,
        prepared: { kind: 'plus', power: 1 },
        attackers,
      },
      BALANCE,
    )
    expect(plus.total).toBe(base.total + 3)
  })
})

describe('れんけい（chain。M24 の D2）', () => {
  const attack = (favorites: readonly boolean[], cap: number) =>
    partyAttack(
      {
        stars: 2,
        weakness: false,
        resisted: false,
        prepared: { kind: 'chain', power: cap },
        attackers: favorites.map((favorite, i) => ({ id: `m${i}`, level: 1, favorite })),
      },
      BALANCE,
    )
  const plain = (favorites: readonly boolean[]) =>
    partyAttack(
      {
        stars: 2,
        weakness: false,
        resisted: false,
        prepared: null,
        attackers: favorites.map((favorite, i) => ({ id: `m${i}`, level: 1, favorite })),
      },
      BALANCE,
    ).total

  it('得意が合った子の数だけ、攻撃した全員に ＋1 ずつ（上限 cap）。合う子が 0 なら ＋0', () => {
    expect(attack([true, false, false], 2).total).toBe(plain([true, false, false]) + 1 * 3)
    expect(attack([true, true, false], 2).total).toBe(plain([true, true, false]) + 2 * 3)
    expect(attack([true, true, true], 2).total).toBe(plain([true, true, true]) + 2 * 3)
    expect(attack([true, true, true], 3).total).toBe(plain([true, true, true]) + 3 * 3)
    expect(attack([false, false], 3).total).toBe(plain([false, false]))
  })

  it('chainBonus は れんけい のときだけ。上限で止める', () => {
    expect(chainBonus({ kind: 'chain', power: 2 }, 3)).toBe(2)
    expect(chainBonus({ kind: 'chain', power: 3 }, 1)).toBe(1)
    expect(chainBonus({ kind: 'double', power: 2 }, 3)).toBe(0)
    expect(chainBonus(null, 3)).toBe(0)
  })
})

describe('attackKindOf', () => {
  it('ため がなければ通常、あればその種類', () => {
    expect(attackKindOf(null)).toBe('normal')
    expect(attackKindOf({ kind: 'double', power: 2 })).toBe('double')
    expect(attackKindOf({ kind: 'starUp', power: 1 })).toBe('starUp')
  })
})

describe('partyAttack（仲間は1匹ずつ攻撃する。M19 の N17）', () => {
  const attackers = [
    { id: 'a', level: 1, favorite: true },
    { id: 'b', level: 1, favorite: false },
    { id: 'c', level: 1, favorite: false },
  ]
  const fav = BALANCE.party.favoriteBonus
  const resist = BALANCE.enemyFavoriteResist

  it('1匹ずつ ★ × 弱点倍率 を出し、得意の子だけ ＋1。合計が入る', () => {
    const r = partyAttack(
      { stars: 2, weakness: true, resisted: false, prepared: null, attackers },
      BALANCE,
    )
    const base = 2 * BALANCE.weaknessMultiplier
    expect(r.hits.map((h) => h.damage)).toEqual([base + fav, base, base])
    expect(r.hits.map((h) => h.by)).toEqual(['a', 'b', 'c'])
    expect(r.total).toBe(3 * base + fav)
  })

  it('敵の得意の −1 は1匹ずつから引く（下限 0）', () => {
    const r = partyAttack(
      { stars: 1, weakness: false, resisted: true, prepared: null, attackers },
      BALANCE,
    )
    expect(r.hits.map((h) => h.damage)).toEqual([
      Math.max(0, 1 + fav - resist),
      Math.max(0, 1 - resist),
      Math.max(0, 1 - resist),
    ])
  })

  it('2ばい は全員の攻撃に効く', () => {
    const prepared = { kind: 'double' as const, power: 2 }
    const plain = partyAttack(
      { stars: 3, weakness: false, resisted: false, prepared: null, attackers },
      BALANCE,
    )
    const doubled = partyAttack(
      { stars: 3, weakness: false, resisted: false, prepared, attackers },
      BALANCE,
    )
    expect(doubled.total).toBe(plain.total * 2)
  })

  it('攻撃する子がいなければ 0', () => {
    expect(
      partyAttack(
        { stars: 5, weakness: true, resisted: false, prepared: null, attackers: [] },
        BALANCE,
      ).total,
    ).toBe(0)
  })
})
