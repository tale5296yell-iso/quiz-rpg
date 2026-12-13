// ふりがなの付いた字の前後で行を切らない（「お／父さん」「1／年」のように折れるのを防ぐ）。
// word-break: keep-all でも <ruby> の前後では切れてしまうので、間に幅のない「切らない印」（U+2060）を入れる。
// 空白・句読点・閉じかっこの後では、今までどおり切れる（「……」の後は、続く言葉と離さない）。共通の Ruby を変えると本番の画面まで変わるので、物語の文にだけ使う。

import type { DisplayMode } from '../game/types.ts'

const GLUE = '⁠'

export function glueRuby(text: string): string {
  return text
    .replace(/(…)(?=[^\s…、。！？」）⁠])/gu, `$1${GLUE}`)
    .replace(/([^\s、。！？…」）⁠])(?=\{)/gu, `$1${GLUE}`)
    .replace(/\}(?=[^\s、。！？…」）{⁠])/gu, `}${GLUE}`)
}

/**
 * 文の終わり（。！？）の後で行を変える（いその指摘 2026-12-14：「基本1文で改行」）。
 * 「」『』の中は、引用が途中で切れないように続ける
 */
export function breakSentences(text: string): string {
  let depth = 0
  let out = ''
  let ended = false
  for (const ch of text) {
    // 「。」の後には空白がなく、「！」「？」の後には空白がある。どちらも改行1つにする
    if (ended && ch === ' ') continue
    if (ended && !/[。！？」』]/u.test(ch)) {
      out += '\n'
      ended = false
    }
    if (ch === '「' || ch === '『') depth += 1
    if (ch === '」' || ch === '』') depth -= 1
    out += ch
    ended = depth === 0 && /[。！？]/u.test(ch)
  }
  return out
}

/** 分かち書きの空白を、幅のない「切ってよい印」に替える（「！」「？」の後の空白は残す） */
const BREAK = '\u200b'

/**
 * 物語の文を、画面に出す形にする。1文ごとに行を変える（出す側は white-space: pre-line）。漢字だけの表示（大人向け）では、小説のように空白なしで続け、行は語の切れ目で折る。
 * ふりがなの表示（子ども向け）では、分かち書きのまま
 */
export function storyText(text: string, mode: DisplayMode): string {
  const glued = glueRuby(breakSentences(text))
  return mode === 'kanji' ? glued.replace(/(?<![！？]) /gu, BREAK) : glued
}
