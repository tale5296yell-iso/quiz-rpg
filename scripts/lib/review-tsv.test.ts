import { describe, expect, it } from 'vitest'
import {
  decodeTsvBytes,
  encodeTsv,
  makeRecord,
  parseTsv,
  sanitizeTsvValue,
  TSV_COLUMNS,
  toRecords,
} from './review-tsv.ts'

const record = makeRecord((column) => `${column}の あたい`)

function bytesOf(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function rowsOf(text: string) {
  const result = parseTsv(text)
  if (!result.ok) throw new Error(result.error)
  return result.rows
}

function cellsOf(text: string) {
  return rowsOf(text).map((r) => r.cells)
}

describe('encodeTsv', () => {
  it('BOM 付きで、見出しの行を付け、改行は CRLF', () => {
    const tsv = encodeTsv([record])
    expect(tsv.startsWith('﻿')).toBe(true)
    expect(tsv).toContain(`${TSV_COLUMNS.join('\t')}\r\n`)
    expect(tsv.endsWith('\r\n')).toBe(true)
    expect(tsv.replace(/\r\n/gu, '')).not.toMatch(/[\r\n]/u)
  })

  it('タブ・改行・" を含む値は書けない（例外）', () => {
    for (const bad of ['a\tb', 'a\nb', 'a\rb', '"apple"']) {
      expect(() => encodeTsv([makeRecord(() => bad)])).toThrow()
    }
  })

  it('sanitizeTsvValue で書ける形にできる', () => {
    expect(sanitizeTsvValue('a\tb\r\nc "d"')).toBe('a b c ”d”')
  })
})

describe('decodeTsvBytes', () => {
  it('BOM を外す。BOM がなくてもよい', () => {
    expect(decodeTsvBytes(bytesOf('﻿あ'))).toEqual({ ok: true, text: 'あ' })
    expect(decodeTsvBytes(bytesOf('あ'))).toEqual({ ok: true, text: 'あ' })
  })

  it('UTF-8 として読めないバイト列（Shift_JIS の「あいう」）はエラー', () => {
    const sjis = new Uint8Array([0x82, 0xa0, 0x82, 0xa2, 0x82, 0xa4])
    expect(decodeTsvBytes(sjis).ok).toBe(false)
  })
})

describe('parseTsv', () => {
  it('CRLF・LF・CR のどれでも行を分け、空の行を飛ばす', () => {
    expect(cellsOf('a\tb\r\nc\td\ne\tf\rg\th\r\n\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
      ['e', 'f'],
      ['g', 'h'],
    ])
  })

  it('引用符で囲んだ値の中のタブ・改行・"" を扱う', () => {
    const rows = rowsOf('x\t"1行目\n2行目"\t"a\tb"\t"say ""hi"""\r\ny\tz\r\n')
    expect(rows.map((r) => r.cells)).toEqual([
      ['x', '1行目\n2行目', 'a\tb', 'say "hi"'],
      ['y', 'z'],
    ])
    // 複数行のセルがあっても、行番号はファイルの中の行
    expect(rows.map((r) => r.line)).toEqual([1, 3])
  })

  it('値の途中の " は文字のまま', () => {
    expect(cellsOf('a"b\tc')).toEqual([['a"b', 'c']])
  })

  it('末尾の空のセルも数える', () => {
    expect(cellsOf('a\t\t\n')).toEqual([['a', '', '']])
  })

  it('閉じていない引用符はエラー（後ろの行を飲み込まない）', () => {
    const result = parseTsv('a\t"oops\r\nb\tc\r\nd\te\r\n')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('1行目')
  })

  it('閉じた引用符のあとに文字が続くものはエラー（値が黙って変わらない）', () => {
    const result = parseTsv('x\ty\r\na\t"なに"は？\r\n')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('2行目')
  })
})

describe('toRecords', () => {
  it('列を名前で探す（並べ替えても読める）。値は NFC にそろえる', () => {
    const reversed = [...TSV_COLUMNS].reverse()
    const rows = [
      { line: 1, cells: reversed },
      { line: 2, cells: reversed.map((c) => (c === 'text' ? 'が' : c)) },
    ]
    const result = toRecords(rows)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.records[0]?.record.draftId).toBe('draftId')
      expect(result.records[0]?.record.text).toBe('が')
      expect(result.records[0]?.line).toBe(2)
    }
  })

  it('足りない列があればエラー。空の TSV もエラー', () => {
    const result = toRecords([{ line: 1, cells: TSV_COLUMNS.filter((c) => c !== 'status') }])
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('status')
    expect(toRecords([]).ok).toBe(false)
  })

  it('書き出して読み直すと、同じ値に戻る', () => {
    const decoded = decodeTsvBytes(bytesOf(encodeTsv([record])))
    if (!decoded.ok) throw new Error(decoded.error)
    const result = toRecords(rowsOf(decoded.text))
    expect(result.ok && result.records.map((r) => r.record)).toEqual([record])
  })
})
