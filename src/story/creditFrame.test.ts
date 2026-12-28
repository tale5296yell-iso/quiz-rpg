import { expect, it } from 'vitest'
import { beat, creditFrame } from './creditFrame.ts'

it('担当の組が中央を通るときは対応する絵が見え、次の絵に替わっても文字が飛ばない', () => {
  for (const i of [0, 1, 10, 18]) {
    const mid = creditFrame(i, beat / 2, false, false)
    expect(mid).toEqual({ offset: -(100 * i) || 0, image: 1, roll: 1 })
    const end = creditFrame(i, beat, false, false)
    expect(end.offset).toBe(creditFrame(i + 1, 0, false, false).offset)
    expect(end.image).toBe(0)
  }
})

it('最後の絵とお礼は中央で一緒に現れ、4秒以上静止してから一緒に消える', () => {
  const final = (ms: number) => creditFrame(20, ms, true, false)
  expect(final(0).roll).toBe(0)
  expect(final(1200)).toEqual({ offset: 0, image: 1, roll: 1 })
  expect(final(5200)).toEqual(final(1200))
  expect(final(beat)).toEqual({ offset: 0, image: 1, roll: 0 })
  expect(creditFrame(10, 0, false, true)).toEqual(final(1200))
  expect(creditFrame(20, beat, true, true)).toEqual(final(1200))
})
