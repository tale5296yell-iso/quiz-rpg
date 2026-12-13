// 画面の文言の1件（M3 の 2.12）。文言はふりがな記法で書き、種類ごとの行数の上限を text.test.ts が確かめる。
// 差し込みは <name> の形の目印で書き、fill（または say）で値に置き換える。

import type { TextKind } from './layout.ts'
import { breakSentences } from './sentences.ts'

export type TextEntry = {
  readonly kind: TextKind
  /** ふりがな記法つきの文言（差し込みの目印 <name> を含んでよい） */
  readonly text: string
}

export function t(kind: TextKind, text: string): TextEntry {
  return { kind, text }
}

const PLACEHOLDER = /<([a-zA-Z]+)>/g

/** 差し込みの目印の名前の一覧 */
export function placeholdersOf(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '')
}

/** 差し込みの目印 <name> を値に置き換える。値がない目印はそのまま残す（テストで見つける） */
export function fill(text: string, values: Readonly<Record<string, string | number>> = {}): string {
  return text.replace(PLACEHOLDER, (whole, name: string) => {
    const value = values[name]
    return value === undefined ? whole : String(value)
  })
}

/** 1文ごとに行を変える種類（何行かにわたる文）。ボタンや見出しは1行のまま */
const BY_SENTENCE: ReadonlySet<TextKind> = new Set<TextKind>(['bubble', 'note', 'guide'])

/** 文言を値で埋めた、ふりがな記法つきの文字列 */
export function say(entry: TextEntry, values?: Readonly<Record<string, string | number>>): string {
  const text = fill(entry.text, values)
  return BY_SENTENCE.has(entry.kind) ? breakSentences(text) : text
}
