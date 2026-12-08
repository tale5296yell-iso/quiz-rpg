import { describe, expect, it } from 'vitest'
import { BALANCE } from './balance.ts'
import { attackDamage, comboHint, planAttack } from './damage.ts'

describe('planAttack（コンボの倍率。design.md 4.5）', () => {
  it('コンボ1〜15の攻撃の種類', () => {
    const kinds = Array.from({ length: 15 }, (_, i) => planAttack(i + 1, false, BALANCE).kind)
    expect(kinds).toEqual([
      'normal', // 1
      'normal', // 2
      'special', // 3
      'normal', // 4
      'normal', // 5
      'special', // 6
      'normal', // 7
      'normal', // 8
      'special', // 9
      'super', // 10：超必殺技は10の1回だけ
      'normal', // 11
      'special', // 12：10を超えても3の倍数で必殺技
      'normal', // 13
      'normal', // 14
      'special', // 15
    ])
  })

  it('先制必殺技：最初の正解は少なくとも必殺技', () => {
    expect(planAttack(1, true, BALANCE)).toEqual({ kind: 'special', opening: true })
    // コンボだけでも必殺技になる場合は、先制必殺技の印を付けない
    expect(planAttack(6, true, BALANCE)).toEqual({ kind: 'special', opening: false })
  })

  it('先制必殺技がコンボ10と重なったら、超必殺技を優先する', () => {
    expect(planAttack(10, true, BALANCE)).toEqual({ kind: 'super', opening: false })
  })
})

describe('attackDamage（design.md 4.4）', () => {
  it('★ × 弱点倍率 × コンボ倍率', () => {
    expect(attackDamage({ stars: 3, weakness: false, kind: 'normal' }, BALANCE)).toBe(3)
    expect(attackDamage({ stars: 3, weakness: true, kind: 'normal' }, BALANCE)).toBe(6)
    expect(attackDamage({ stars: 3, weakness: true, kind: 'special' }, BALANCE)).toBe(12)
    expect(attackDamage({ stars: 5, weakness: true, kind: 'super' }, BALANCE)).toBe(30)
    expect(attackDamage({ stars: 1, weakness: false, kind: 'super' }, BALANCE)).toBe(3)
  })
})

describe('comboHint（予告）', () => {
  it('3で割った余りが2のときは、次が必殺技', () => {
    expect(comboHint(2, false, BALANCE)).toEqual({ nextSpecial: true, toSuper: null })
    expect(comboHint(5, false, BALANCE)).toEqual({ nextSpecial: true, toSuper: null })
    expect(comboHint(4, false, BALANCE)).toEqual({ nextSpecial: false, toSuper: null })
  })

  it('コンボ7〜9では、超必殺技までの回数を返す（8 は次が必殺技でもある）', () => {
    expect(comboHint(7, false, BALANCE)).toEqual({ nextSpecial: false, toSuper: 3 })
    expect(comboHint(8, false, BALANCE)).toEqual({ nextSpecial: true, toSuper: 2 })
    expect(comboHint(9, false, BALANCE)).toEqual({ nextSpecial: true, toSuper: 1 })
    expect(comboHint(10, false, BALANCE)).toEqual({ nextSpecial: false, toSuper: null })
    expect(comboHint(11, false, BALANCE)).toEqual({ nextSpecial: true, toSuper: null })
  })

  it('先制必殺技が残っていれば、次が必殺技', () => {
    expect(comboHint(0, true, BALANCE)).toEqual({ nextSpecial: true, toSuper: null })
  })
})
