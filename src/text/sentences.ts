// 1文ごとに行を変える（いその指摘 2026-12-14：「基本1文で改行」）。はじめは物語の文だけに入れ、戦闘などの窓が漏れていた。
// 文言（say の吹き出し・説明・案内）、問題文と解説、図鑑の説明、物語の文の、どれもここを通す。出す側は Ruby・TypeText が改行を見せる。

/**
 * 文の終わり（。！？）の後に \n を入れる。「」『』の中は、引用が途中で切れないように続ける。
 * もう \n があるところには足さない（何度通しても同じ）
 */
export function breakSentences(text: string): string {
  let depth = 0
  let out = ''
  let ended = false
  for (const ch of text) {
    // 「。」の後には空白がないことが、「！」「？」の後には空白があることが多い。どちらも改行1つにする
    if (ended && (ch === ' ' || ch === '\n')) continue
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
