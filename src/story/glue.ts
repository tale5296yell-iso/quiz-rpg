// ふりがなの付いた字の前後で行を切らない（「お／父さん」「1／年」のように折れるのを防ぐ）。
// word-break: keep-all でも <ruby> の前後では切れてしまうので、間に幅のない「切らない印」（U+2060）を入れる。
// 空白・句読点・閉じかっこの後では、今までどおり切れる。共通の Ruby を変えると本番の画面まで変わるので、物語の文にだけ使う。

const GLUE = '⁠'

export function glueRuby(text: string): string {
  return text
    .replace(/([^\s、。！？…」）⁠])(?=\{)/gu, `$1${GLUE}`)
    .replace(/\}(?=[^\s、。！？…」）{⁠])/gu, `}${GLUE}`)
}
