// 1問ごとの検査（design.md 8.6・9.2・5.3）。本番の問題にも下書きにも使う。

import type { Balance } from '../game/balance.ts'
import { findBareKanji, isRubySeg, parseFurigana, toPlainText } from './furigana.ts'
import type { QuestionBody } from './schema.ts'

export type IssueLevel = 'error' | 'warning'

export type FieldIssue = {
  readonly level: IssueLevel
  /** text・correct・wrong1〜wrong3・explanation、または問題全体なら '-' */
  readonly field: string
  readonly message: string
}

/** 検査する欄の名前と値（TSV の列名にそろえる） */
export function questionFieldEntries(q: QuestionBody): readonly (readonly [string, string])[] {
  return [
    ['text', q.text],
    ['correct', q.correct],
    ['wrong1', q.wrong[0]],
    ['wrong2', q.wrong[1]],
    ['wrong3', q.wrong[2]],
    ['explanation', q.explanation],
  ]
}

const CHOICE_FIELDS = new Set(['correct', 'wrong1', 'wrong2', 'wrong3'])

// biome-ignore lint/suspicious/noControlCharactersInRegex: 制御文字を見つけるための正規表現
const CONTROL = /[\u0000-\u001f\u007f]/u
/** 表計算ソフトが式や文字列の印として解釈するおそれのある先頭の文字 */
const SPREADSHEET_PREFIX = /^[=+\-@']/u
/** 時期によって答えが変わりやすい語（design.md 5.3） */
const TIME_SENSITIVE_WORDS = [
  '最新',
  'さいしん',
  '現在',
  'げんざい',
  '今年',
  'ことし',
  '最近',
  'さいきん',
  '世界一',
  'せかいいち',
  '日本一',
  'にっぽんいち',
  'にほんいち',
  '現役',
  'げんえき',
  // 「いま」だけだと「いまから」「いままで」などで誤検出が多いので、「いまの」の形で見る
  '今の',
  'いまの',
  // ひらがなの「じんこう」は「人工」と区別できないので、漢字だけで見る
  '人口',
  '記録',
  'きろく',
] as const

/**
 * 比べるための形（重複の判定に使う）。表示文字を NFKC で正規化し、空白を除く。
 * 不正な記法なら null。
 */
export function normalizeForCompare(src: string): string | null {
  const parsed = parseFurigana(src)
  if (!parsed.ok) return null
  const plain = parsed.segs.map((seg) => (isRubySeg(seg) ? seg.base : seg.t)).join('')
  return plain.normalize('NFKC').replace(/\s/gu, '')
}

/** 表示文字の長さ（コードポイント数）。不正な記法なら null */
export function plainLength(src: string): number | null {
  try {
    return [...toPlainText(src)].length
  } catch {
    return null
  }
}

function limitOf(field: string, limits: Balance['contentLimits']): number {
  if (field === 'text') return limits.questionText
  if (field === 'explanation') return limits.explanation
  return limits.choice
}

/** 1問を検査する。エラーと警告を、欄ごとに返す */
export function checkQuestion(q: QuestionBody, balance: Balance): FieldIssue[] {
  const issues: FieldIssue[] = []
  const flags = q.flags ?? []
  const allowBareKanji = flags.includes('allowBareKanji')
  const noRubyInChoices = flags.includes('noRubyInChoices')
  const add = (level: IssueLevel, field: string, message: string) =>
    issues.push({ level, field, message })

  for (const [field, value] of questionFieldEntries(q)) {
    if (CONTROL.test(value)) {
      add('error', field, 'タブ・改行などの制御文字があります')
    }
    if (value.includes('"')) {
      add('error', field, '半角の " があります。引用は「」や “ ” を使います')
    }
    if (value !== value.normalize('NFC')) {
      add('error', field, 'NFC に正規化されていません')
    }
    if (value !== value.trim()) {
      add('warning', field, '先頭か末尾に空白があります')
    }
    if (SPREADSHEET_PREFIX.test(value)) {
      add(
        'warning',
        field,
        `先頭が「${value.charAt(0)}」です。表計算ソフトが式として扱うおそれがあります`,
      )
    }

    const parsed = parseFurigana(value)
    if (!parsed.ok) {
      add(
        'error',
        field,
        `ふりがな記法の誤り（${parsed.error.index}文字目）: ${parsed.error.message}`,
      )
      continue
    }
    if (noRubyInChoices && CHOICE_FIELDS.has(field) && parsed.segs.some(isRubySeg)) {
      add('error', field, 'noRubyInChoices の問題なのに、選択肢にふりがなが付いています')
    }
    if (!allowBareKanji) {
      const bare = findBareKanji(parsed.segs)
      if (bare.length > 0) {
        add('warning', field, `ふりがなのない漢字があります: ${[...new Set(bare)].join('')}`)
      }
    }
    const length = plainLength(value) ?? 0
    const limit = limitOf(field, balance.contentLimits)
    if (length > limit) {
      add('warning', field, `長すぎます（${length}文字。目安は${limit}文字まで）`)
    }
    const plain = toPlainText(value)
    const words = TIME_SENSITIVE_WORDS.filter((word) => plain.includes(word))
    if (words.length > 0) {
      add('warning', field, `時期によって答えが変わるおそれのある語があります: ${words.join('、')}`)
    }
  }

  // 4つの選択肢が、表示の上で互いに重複しない
  const choices = [q.correct, ...q.wrong].map(normalizeForCompare)
  if (choices.every((c) => c !== null)) {
    if (new Set(choices).size !== choices.length) {
      add('error', '-', '正解とまちがいの選択肢に、同じものがあります')
    }
  }
  return issues
}
