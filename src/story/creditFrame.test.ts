import { expect, it } from 'vitest'
import { beat, creditFrame, lastBeat } from './creditFrame.ts'

it('担当の組が中央を通るときは対応する絵が見え、次の絵に替わっても文字が飛ばない', () => {
  for (const i of [0, 1, 10, 18]) {
    const mid = creditFrame(i, beat / 2, false, false)
    expect(mid).toEqual({ offset: -(100 * i) || 0, image: 1, roll: 1 })
    const end = creditFrame(i, beat, false, false)
    expect(end.offset).toBe(creditFrame(i + 1, 0, false, false).offset)
    expect(end.image).toBe(0)
  }
})

it('お礼は家の絵とともに下から入り、中央で4秒以上待って絵と一緒に消える', () => {
  const final = (ms: number) => creditFrame(20, ms, true, false)
  expect(final(0)).toEqual({ offset: 50, image: 1, roll: 0 })
  expect(final(beat / 4)).toEqual({ offset: 25, image: 1, roll: 1 })
  const held = { offset: 0, image: 1, roll: 1 }
  expect(final(beat / 2)).toEqual(held)
  expect(final(beat / 2 + 4000)).toEqual(held)
  expect(final(lastBeat)).toEqual({ offset: 0, image: 1, roll: 0 })
  expect(creditFrame(10, 0, false, true)).toEqual(held)
  expect(creditFrame(20, beat, true, true)).toEqual(held)
})
