// ふりがなの付いた字の前後で行を切らない（「お／父さん」「1／年」のように折れるのを防ぐ）。
// word-break: keep-all でも <ruby> の前後では切れてしまうので、間に幅のない「切らない印」（U+2060）を入れる。
// 空白・句読点・閉じかっこの後では、今までどおり切れる（「……」の後は、続く言葉と離さない）。共通の Ruby を変えると本番の画面まで変わるので、物語の文にだけ使う。

import type { DisplayMode } from '../game/types.ts'
import { breakSentences } from '../text/sentences.ts'

const GLUE = '⁠'

export function glueRuby(text: string): string {
  return text
    .replace(/(…)(?=[^\s…、。！？」）⁠])/gu, `$1${GLUE}`)
    .replace(/([^\s、。！？…」）⁠])(?=\{)/gu, `$1${GLUE}`)
    .replace(/\}(?=[^\s、。！？…」）{⁠])/gu, `}${GLUE}`)
}

/** 分かち書きの空白を、幅のない「切ってよい印」に替える（「！」「？」の後の空白は残す） */
const BREAK = '\u200b'

/**
 * 物語の文を、画面に出す形にする。1文ごとに行を変える（出す側は white-space: pre-line）。漢字だけの表示（大人向け）では、小説のように空白なしで続け、行は語の切れ目で折る。
 * ふりがなの表示（子ども向け）では、分かち書きのまま
 */
export function storyText(text: string, mode: DisplayMode): string {
  // 引用内の「！　」などは残し、文の区切りで改行した後に残る空白だけを除く。
  const lines = breakSentences(text).replace(/([。！？]\n)[ \u3000]+/gu, '$1')
  const glued = glueRuby(lines)
  return mode === 'kanji' ? glued.replace(/(?<![！？]) /gu, BREAK) : glued
}

// 城の台本は読点と分かち書きが文節の境目。どちらの表示でも空白を見せず、
// その中で「す／ぐ」や名前が割れないよう、ルビ記法を一つの単位としてつなぐ。
export function castleText(text: string, mode: DisplayMode): string {
  return breakSentences(text)
    .replace(/([。！？]\n)[ 　]+/gu, '$1')
    .replace(/(?<![！？]) /gu, BREAK)
    .replace(/[^\s\u200b、。！？]+/gu, (phrase) => {
      const units = phrase.match(/\{[^}]+\}|./gu) ?? []
      return units
        .map((unit) =>
          mode === 'kanji' && unit.startsWith('{')
            ? Array.from(unit.slice(1, unit.indexOf('|'))).join(GLUE)
            : unit,
        )
        .join(GLUE)
    })
}
