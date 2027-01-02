import { expect, it } from 'vitest'
import { hpPercent } from './bossHp.ts'

it('通常戦とぬし戦で、倒すまでは1%以上、削った後は99%以下で表示する', () => {
  expect([0, 1, 1000, 3999, 4000].map((hp) => hpPercent(hp, 4000))).toEqual([0, 1, 25, 99, 100])
  expect(hpPercent(0, 0)).toBe(0)
})
