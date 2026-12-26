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
