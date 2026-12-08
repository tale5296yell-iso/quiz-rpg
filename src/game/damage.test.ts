import { describe, expect, it } from 'vitest'
import { BALANCE, type Balance } from './balance.ts'
import { attackDamage, attackKindOf } from './damage.ts'

const withHinotama = (effect: 'plus' | 'double'): Balance => ({
  ...BALANCE,
  spells: { ...BALANCE.spells, hinotama: { ...BALANCE.spells.hinotama, effect } },
})

describe('attackDamage（design.md 4.4、M7 の D3）', () => {
  it('通常：★ × 弱点倍率', () => {
    expect(attackDamage({ stars: 3, weakness: false, prepared: null }, BALANCE)).toBe(3)
    expect(attackDamage({ stars: 3, weakness: true, prepared: null }, BALANCE)).toBe(6)
  })

  it('ひっさつ：★ × 弱点倍率 × 2。最大は ★ × 4（★4・弱点でボスの HP 16）', () => {
    expect(attackDamage({ stars: 3, weakness: false, prepared: 'special' }, BALANCE)).toBe(6)
    expect(attackDamage({ stars: 4, weakness: true, prepared: 'special' }, BALANCE)).toBe(16)
    expect(attackDamage({ stars: 5, weakness: true, prepared: 'special' }, BALANCE)).toBe(20)
  })

  it('ひのたま（＋2）：★ × 弱点倍率 ＋ 2（＋2 は弱点で倍にならない）', () => {
    const b = withHinotama('plus')
    expect(attackDamage({ stars: 1, weakness: false, prepared: 'hinotama' }, b)).toBe(3)
    expect(attackDamage({ stars: 3, weakness: true, prepared: 'hinotama' }, b)).toBe(8)
  })

  it('ひのたま（2ばい）：★ × 2。弱点と重ならない', () => {
    const b = withHinotama('double')
    expect(attackDamage({ stars: 1, weakness: false, prepared: 'hinotama' }, b)).toBe(2)
    expect(attackDamage({ stars: 3, weakness: true, prepared: 'hinotama' }, b)).toBe(6)
  })
})

describe('attackKindOf', () => {
  it('ため がなければ通常、あればその種類', () => {
    expect(attackKindOf(null)).toBe('normal')
    expect(attackKindOf('special')).toBe('special')
    expect(attackKindOf('hinotama')).toBe('hinotama')
  })
})
