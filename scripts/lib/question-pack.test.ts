import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { unpackQuestions } from '../../src/data/unpackQuestions.ts'
import { packQuestions } from './question-pack.ts'

const directory = new URL('../../src/data/questions/', import.meta.url)

test('全ジャンルで配布用に短縮しても、ID・選択肢・解説・フラグを含めて元に戻る', () => {
  for (const filename of readdirSync(directory).filter((name) => name.endsWith('.json'))) {
    const genre = filename.slice(0, -5)
    const source = readFileSync(new URL(filename, directory), 'utf8')
    const raw = JSON.parse(source)
    expect(unpackQuestions(raw, genre)).toBe(raw)
    const rows = JSON.parse(JSON.stringify(packQuestions(source, genre)))
    expect(unpackQuestions(rows, genre)).toStrictEqual(raw)
  }
})

test('本文が短縮記号を含む場合も、辞書と混同しない', () => {
  const source = readFileSync(new URL('eigo.json', directory), 'utf8')
  const raw = JSON.parse(source).slice(0, 10)
  raw[0].text = '~00'
  const packed = packQuestions(JSON.stringify(raw), 'eigo')
  expect(packed[0]?.length).toBeGreaterThan(0)
  expect(unpackQuestions(packed, 'eigo')).toStrictEqual(raw)
  raw[2].correct = '~0a'
  const plain = packQuestions(JSON.stringify(raw), 'eigo')
  expect(plain[0]).toEqual([])
  expect(unpackQuestions(plain, 'eigo')).toStrictEqual(raw)
})

test('繰り返す仮名も辞書に入れ、空白や句読点まで復元する', () => {
  const raw = JSON.parse(readFileSync(new URL('eigo.json', directory), 'utf8')).slice(0, 6)
  for (const q of raw) q.explanation = 'これは {何|なに}かな？ ヒントは ここだよ。'
  const packed = packQuestions(JSON.stringify(raw), 'eigo')
  expect(packed[0]).toContain('ヒントは ')
  expect(unpackQuestions(packed, 'eigo')).toStrictEqual(raw)
})
