// src/game/ が「決定的な純粋関数」であるためのルールを守っているかを確かめる（design.md 8.2、CLAUDE.md）。
// DOM の API などは、tsconfig.game.json（lib に DOM を入れない）が型チェックで防ぐ。ここでは型では防げないものを見る。

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const gameDir = resolve(import.meta.dirname, '..', 'src', 'game')

/** import する先の書き方（静的 import・副作用だけの import・動的 import・export from） */
const IMPORT_FROM = String.raw`(?:\bfrom\s+|\bimport\s*\(?\s*)['"]`

function importOf(target: string): RegExp {
  return new RegExp(`${IMPORT_FROM}${target}`)
}

const FORBIDDEN: readonly { readonly pattern: RegExp; readonly reason: string }[] = [
  { pattern: /\bMath\.random\b/, reason: 'Math.random（乱数は rngState から引く）' },
  { pattern: /\bDate\.now\b/, reason: 'Date.now（時刻は引数で受け取る）' },
  { pattern: /\bnew\s+Date\b/, reason: 'new Date（時刻は引数で受け取る）' },
  { pattern: /\bcrypto\b/, reason: 'crypto（ID は引数で受け取る）' },
  { pattern: /\bperformance\b/, reason: 'performance（時刻は引数で受け取る）' },
  { pattern: /\blocalStorage\b/, reason: 'localStorage（保存は src/db の責任）' },
  {
    pattern: importOf(String.raw`(?:react|react-dom|dexie)(?:\/[^'"]*)?['"]`),
    reason: 'React・Dexie の import',
  },
  {
    pattern: importOf(String.raw`@\/(?:db|ui)(?:\/[^'"]*)?['"]`),
    reason: 'src/db・src/ui の import',
  },
  {
    pattern: importOf(String.raw`(?:\.\.\/)+(?:db|ui)(?:\/[^'"]*)?['"]`),
    reason: 'src/db・src/ui の import',
  },
  {
    pattern: importOf(String.raw`(?:@\/|(?:\.\.\/)+)data\/load(?:\.ts)?['"]`),
    reason: 'load.ts の import（コンテンツは ctx で受け取る）',
  },
]

/** balance.ts 以外で BALANCE を使っていないか（ロジックは ctx で Balance 型の値を受け取る） */
const BALANCE_VALUE = /\bBALANCE\b/

/**
 * 行全体がコメントの行だけを取り除く（コメントの中の単語で誤検出しないように）。
 * 行末のコメントや文字列の中の記号は解釈しない（取り除きすぎて違反を見逃さないように）。
 * そのため、src/game では行末のコメントに禁止した単語を書かない。
 */
function stripCommentLines(source: string): string {
  return source
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .join('\n')
}

function findViolations(source: string): string[] {
  const code = stripCommentLines(source)
  return FORBIDDEN.filter(({ pattern }) => pattern.test(code)).map(({ reason }) => reason)
}

function listFiles(dir: string): string[] {
  const found: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      found.push(...listFiles(path))
    } else {
      found.push(path)
    }
  }
  return found
}

const isTest = (file: string) => /\.test\.tsx?$/.test(file)
const sourceFiles = listFiles(gameDir).filter((file) => /\.tsx?$/.test(file) && !isTest(file))

describe('src/game のルール', () => {
  it('禁止したものを使っていない', () => {
    const violations = sourceFiles.flatMap((file) =>
      findViolations(readFileSync(file, 'utf8')).map(
        (reason) => `${relative(gameDir, file)}: ${reason}`,
      ),
    )
    expect(violations).toEqual([])
  })

  it('JSX（.tsx）のファイルがない（JSX は react/jsx-runtime を自動で import するため）', () => {
    const tsx = listFiles(gameDir).filter((file) => file.endsWith('.tsx'))
    expect(tsx.map((file) => relative(gameDir, file))).toEqual([])
  })

  it('balance.ts 以外で BALANCE を使っていない（import type { Balance } はよい）', () => {
    const users = sourceFiles
      .filter((file) => !file.endsWith('balance.ts'))
      .filter((file) => BALANCE_VALUE.test(stripCommentLines(readFileSync(file, 'utf8'))))
      .map((file) => relative(gameDir, file))
    expect(users).toEqual([])
  })
})

describe('検査そのもの', () => {
  it('違反を見つけられる', () => {
    const cases = [
      'const x = Math.random()',
      'const t = Date.now()',
      'const d = new Date()',
      'const d = new Date',
      'const id = crypto.randomUUID()',
      'const { randomUUID } = globalThis.crypto',
      'const t = performance.now()',
      "import { useState } from 'react'",
      "import 'react-dom/client'",
      "const m = await import('dexie')",
      "export { db } from '@/db/db.ts'",
      "import { db } from '../db/db.ts'",
      "import { loadContent } from '../data/load.ts'",
      "import { loadContent } from '@/data/load'",
    ]
    for (const source of cases) {
      expect(findViolations(source), source).toHaveLength(1)
    }
  })

  it('文字列の中の // や /* */ で、後ろの違反を見逃さない', () => {
    expect(findViolations("const sep = 'a // b'; const r = Math.random()")).toHaveLength(1)
    expect(findViolations("const a = '/*'; const r = Math.random(); const b = '*/'")).toHaveLength(
      1,
    )
  })

  it('行全体がコメントの行は違反にしない', () => {
    expect(findViolations('// Math.random は使わない\nconst a = 1')).toEqual([])
    expect(findViolations('/**\n * Date.now に依存しない\n */\nconst b = 2')).toEqual([])
  })

  it('許される import は違反にしない', () => {
    expect(findViolations("import { at } from './array.ts'")).toEqual([])
    expect(findViolations("import type { Balance } from './balance.ts'")).toEqual([])
    expect(findViolations("import { parseContent } from '@/data/parseContent.ts'")).toEqual([])
  })
})
