import { describe, expect, it } from 'vitest'
import areas from '../../data/areas.json'
import monsters from '../../data/monsters.json'
import { enemyStrike, enemyVisual } from './enemyVisual.ts'

describe('敵の通常攻撃とためた攻撃', () => {
  it('全ての敵に立ち絵の中の起点があり、未登録用の打撃に頼らない', () => {
    const fallback = enemyVisual('unknown')
    for (const { baseId } of monsters) {
      const visual = enemyVisual(baseId)
      expect(visual, baseId).not.toBe(fallback)
      for (const value of [visual.x, visual.y]) {
        expect(value, baseId).toBeGreaterThan(0)
        expect(value, baseId).toBeLessThan(1)
      }
    }
  })

  it.each([
    ['gouen', 'flame', 0.09, 0.46],
    ['tamategame', 'aqua', 0.31, 0.57],
    ['amatsubasa', 'wind', 0.383, 0.573],
    ['shizukazuno', 'aqua', 0.474, 0.626],
    ['maou', 'punch', 0.86, 0.4],
    ['takumin', 'hammer', 0.84, 0.17],
    ['magutora', 'claw', 0.6, 0.93],
    ['mokomoko', 'ram', 0.5, 0.59],
    ['hiimori', 'flame', 0.24, 0.21],
    ['fugutto', 'aqua', 0.7, 0.49],
    ['chouchin', 'bolt', 0.87, 0.22],
    ['hibayabusa', 'wind', 0.51, 0.53],
    ['kinokon', 'leaf', 0.5, 0.28],
    ['ginmimi', 'light', 0.39, 0.1],
  ])('%s の起点から %s を出す', (baseId, style, x, y) => {
    expect(enemyVisual(baseId)).toEqual({ style, x, y })
  })

  it('拳で攻撃するのは前足・空いた拳・組んだ腕がある7種', () => {
    const punches = monsters.filter((m) => enemyVisual(m.baseId).style === 'punch')
    expect(punches.map((m) => m.baseId).sort()).toEqual([
      'goringo',
      'hyougaguma',
      'maou',
      'shikigorira',
      'tekagezaru',
      'tsugihagi',
      'yoroiwani',
    ])
  })
})

describe('敵の一撃を描く相手', () => {
  const hit = {
    kind: 'enemyAttack',
    effect: 'memberHit',
    targets: ['kinokon'],
    targetAmounts: [9],
    amount: 9,
  } as const
  it('通常攻撃とためた攻撃は実際に受けた仲間に向かう', () => {
    expect(enemyStrike(hit)).toEqual({ target: 'kinokon', strong: false })
    expect(enemyStrike({ ...hit, kind: 'enemyStrong', targets: ['mokomoko'] })).toEqual({
      target: 'mokomoko',
      strong: true,
    })
  })
  it.each(areas.map((a) => a.bossId.split('-')[0] ?? ''))(
    '%sの全体技は命中した札にだけ飛ばす',
    (id) => {
      const sweep = {
        ...hit,
        kind: 'sweep',
        targets: ['a', 'b', 'c'],
        targetAmounts: [0, 2, 4],
      } as const
      expect(enemyStrike(sweep, id)).toEqual({
        target: 'b',
        strong: true,
        sweepTargets: ['b', 'c'],
      })
      expect(enemyStrike({ ...sweep, targetAmounts: [0, 0, 0] }, id)).toBeNull()
      expect(enemyStrike({ ...sweep, kind: 'shieldBlock' }, id)).toBeNull()
      expect(enemyStrike(sweep, 'kinokon')).toBeNull()
    },
  )
  it('全体技・防御・ダメージなし・対象なしでは描かない', () => {
    expect(enemyStrike({ ...hit, kind: 'sweep' })).toBeNull()
    expect(enemyStrike({ ...hit, kind: 'shieldBlock', effect: 'none' })).toBeNull()
    expect(enemyStrike({ ...hit, targetAmounts: [0] })).toBeNull()
    expect(enemyStrike({ ...hit, targets: [] })).toBeNull()
    expect(enemyStrike(null)).toBeNull()
  })
})
