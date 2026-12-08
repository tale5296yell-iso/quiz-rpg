import { describe, expect, it } from 'vitest'
import {
  isFullyTyped,
  partialText,
  TYPE_CHAR_MS,
  TYPE_SPACE_MS,
  typeDurationMs,
  typeUnits,
  visibleUnits,
} from './typewriter.ts'

describe('文字送り', () => {
  const text = '{森|もり}の ぬし'

  it('ふりがなの塊は1単位、ほかは1字ずつ', () => {
    expect(typeUnits(text).map((u) => u.source)).toEqual(['{森|もり}', 'の', ' ', 'ぬ', 'し'])
  })

  it('全文の時間は、字の間隔と空白の間隔の合計。動きを減らす設定では 0', () => {
    expect(typeDurationMs(text, false)).toBe(TYPE_CHAR_MS * 4 + TYPE_SPACE_MS)
    expect(typeDurationMs(text, true)).toBe(0)
  })

  it('時間に応じて出す単位が増える', () => {
    expect(visibleUnits(text, 0, false, false)).toBe(0)
    expect(visibleUnits(text, TYPE_CHAR_MS, false, false)).toBe(1)
    expect(visibleUnits(text, 10_000, false, false)).toBe(5)
  })

  it('全文を出した・動きを減らす設定なら、すぐに全部', () => {
    expect(visibleUnits(text, 0, true, false)).toBe(5)
    expect(visibleUnits(text, 0, false, true)).toBe(5)
    expect(isFullyTyped(text, 0, true, false)).toBe(true)
    expect(isFullyTyped(text, 0, false, false)).toBe(false)
  })

  it('途中までの文は、ふりがな記法のまま（漢字の途中で切らない）', () => {
    expect(partialText(text, 1)).toBe('{森|もり}')
    expect(partialText(text, 3)).toBe('{森|もり}の ')
    expect(partialText(text, 99)).toBe(text)
    expect(partialText(text, 0)).toBe('')
  })

  it('記法が壊れていれば、全体を1単位で出す', () => {
    expect(typeUnits('{森|').map((u) => u.source)).toEqual(['{森|'])
    expect(partialText('{森|', 1)).toBe('{森|')
  })
})
