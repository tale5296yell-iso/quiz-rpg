// 文言の種類ごとの「1行の字数」と「行数の上限」、単語単位の折り返しを模す関数（M3 の D16・2.12）。
// 画面の文言は分かち書き（半角の空白で区切る）で、CSS の word-break: keep-all で単語の切れ目で折り返す。
// 字数は 375px 幅（左右の余白を除いて約 340px）で、本文 20px・小さい字 16px を目安にした。

import { isRubySeg, parseFurigana, type Seg } from '../data/furigana.ts'

export type TextKind =
  /** 吹き出し・メッセージ（1文ごとに行を変えて、3行まで） */
  | 'bubble'
  /** 説明（呪文を覚えたときの説明など。1文ごとに行を変えて、4行まで） */
  | 'note'
  /** 横幅いっぱいのボタン（1行） */
  | 'wide'
  /** 2列のボタン（2行まで） */
  | 'half'
  /** 見出し・ラベル（1行） */
  | 'label'
  /** 敵の上に1回だけ出す長めの案内（4行まで。M20：はじめての気絶） */
  | 'guide'
  /** 物語の会話の窓（M22。17px の字で4行まで） */
  | 'talk'
  /** 物語の手紙の1段落（M22。手書きの字は大きいので1行が短い） */
  | 'letter'

export const TEXT_LAYOUT: Readonly<Record<TextKind, { perLine: number; maxLines: number }>> = {
  bubble: { perLine: 16, maxLines: 3 },
  note: { perLine: 16, maxLines: 4 },
  wide: { perLine: 15, maxLines: 1 },
  half: { perLine: 7, maxLines: 2 },
  label: { perLine: 16, maxLines: 1 },
  guide: { perLine: 16, maxLines: 4 },
  talk: { perLine: 18, maxLines: 4 },
  letter: { perLine: 13, maxLines: 5 },
}

/** 半角の空白の幅（全角1文字を1とする） */
const SPACE_WIDTH = 0.5
/** ルビの1文字の幅（rt は 0.5em） */
const RUBY_CHAR_WIDTH = 0.5

type Mode = 'kanji' | 'furigana'

function charWidth(ch: string): number {
  // 半角の英数字・記号は、全角の約半分
  return /^[\x21-\x7e]$/.test(ch) ? 0.6 : 1
}

function textWidth(text: string): number {
  let width = 0
  for (const ch of text) width += charWidth(ch)
  return width
}

/** 分かち書きの語（空白で区切った単位）の幅の列。ルビは、親文字と読み（0.5字）の広い方 */
function wordWidths(segs: readonly Seg[], mode: Mode): number[] {
  const words: number[] = []
  let current = 0
  let hasWord = false
  const push = () => {
    if (hasWord) words.push(current)
    current = 0
    hasWord = false
  }
  for (const seg of segs) {
    if (isRubySeg(seg)) {
      const base = textWidth(seg.base)
      current += mode === 'furigana' ? Math.max(base, [...seg.ruby].length * RUBY_CHAR_WIDTH) : base
      hasWord = true
      continue
    }
    for (const ch of seg.t) {
      if (ch === ' ') {
        push()
      } else {
        current += charWidth(ch)
        hasWord = true
      }
    }
  }
  push()
  return words
}

/**
 * 単語単位で折り返したときの行数（keep-all を模す）。1行に収まらない長い語だけは、
 * overflow-wrap: anywhere と同じく途中で折り返す。不正な記法なら例外。
 */
export function countLines(text: string, perLine: number, mode: Mode): number {
  // \n は改行（.ruby-lines の white-space: pre-line）。区切った段ごとに数えて足す
  if (text.includes('\n')) {
    return text
      .split('\n')
      .reduce((sum, part) => sum + Math.max(1, countLines(part, perLine, mode)), 0)
  }
  const parsed = parseFurigana(text)
  if (!parsed.ok) throw new Error(`ふりがな記法の誤り: ${parsed.error.message}`)
  let lines = 0
  let lineWidth = 0
  for (const word of wordWidths(parsed.segs, mode)) {
    if (lines === 0) {
      lines = 1
    }
    const needed = lineWidth === 0 ? word : lineWidth + SPACE_WIDTH + word
    if (needed <= perLine) {
      lineWidth = needed
      continue
    }
    if (lineWidth !== 0) {
      lines += 1
    }
    if (word <= perLine) {
      lineWidth = word
    } else {
      // 長い語は途中で折り返す
      const extra = Math.ceil(word / perLine) - 1
      lines += extra
      lineWidth = word - extra * perLine
    }
  }
  return lines
}
