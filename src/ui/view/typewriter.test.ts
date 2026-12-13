import { describe, expect, it } from 'vitest'
import { TYPE_CHAR_MS, TYPE_SPACE_MS, typeDurationMs, typeUnits } from './typewriter.ts'

describe('文字送り', () => {
  const text = '{森|もり}の ぬし'

  it('ふりがなの塊は1単位、ほかは1字ずつ', () => {
    expect(typeUnits(text).map((u) => [u.text, u.ruby])).toEqual([
      ['森', 'もり'],
      ['の', null],
      [' ', null],
      ['ぬ', null],
      ['し', null],
    ])
  })

  it('全文の時間は、字の間隔と空白の間隔の合計。動きを減らす設定では 0', () => {
    expect(typeDurationMs(text, false)).toBe(TYPE_CHAR_MS * 4 + TYPE_SPACE_MS)
    expect(typeDurationMs(text, true)).toBe(0)
  })

  it('見え始める時間は、前の字の時間の合計（漢字の塊は、字の数だけかける）', () => {
    expect(typeUnits('{冒険|ぼうけん}に 行').map((u) => u.at)).toEqual([
      0,
      TYPE_CHAR_MS * 2,
      TYPE_CHAR_MS * 3,
      TYPE_CHAR_MS * 3 + TYPE_SPACE_MS,
    ])
  })

  it('幅のない印は、時間を使わない', () => {
    expect(typeDurationMs('お\u2060父\u200bさん', false)).toBe(TYPE_CHAR_MS * 4)
  })

  it('記法が壊れていれば、全体を1単位で出す', () => {
    expect(typeUnits('{森|').map((u) => u.text)).toEqual(['{森|'])
  })
})
