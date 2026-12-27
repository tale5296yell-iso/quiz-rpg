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

// 城は分かち書きのない文が多い。短い引用と文末の数文字を、ルビを崩さずまとめる。
export function castleText(text: string, mode: DisplayMode): string {
  return storyText(text, mode).replace(/[^\n、。！？]+/gu, (phrase) => {
    const units: string[] = phrase.replaceAll(GLUE, '').match(/\{[^}]+\}|./gu) ?? []
    const tail = Math.max(0, units.length - 5)
    let quoteEnd = -1
    let line = ''
    for (const [i, unit] of units.entries()) {
      const prev = units[i - 1]
      if (unit === '「' || unit === '『') {
        const end = units.indexOf(unit === '「' ? '」' : '』', i + 1)
        if (end > i && end - i <= 10)
          quoteEnd = units[end + 1] === 'っ' && units[end + 2] === 'て' ? end + 2 : end
      }
      if (prev && !/[\s\u200b]/u.test(prev + unit)) {
        if ((unit === '「' || unit === '『') && quoteEnd > i) line += BREAK
        else if (
          i <= quoteEnd ||
          i > tail ||
          (unit.startsWith('{') && (mode !== 'kanji' || prev === 'お' || prev.endsWith('}'))) ||
          (prev.endsWith('}') && (mode !== 'kanji' || /^[ぁ-ゖ]/u.test(unit))) ||
          prev === '…'
        )
          line += GLUE
      }
      // 漢字表示では Ruby が読みを外す際に、熟語の内部も折り返し候補になってしまう。
      line +=
        mode === 'kanji' && unit.startsWith('{')
          ? Array.from(unit.slice(1, unit.indexOf('|'))).join(GLUE)
          : unit
    }
    return line
  })
}
