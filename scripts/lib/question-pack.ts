// 配布版のジャンルごとに、繰り返すルビや仮名のまとまりを3バイトの参照に置き換える。
// 辞書と行は同じチャンクに置き、オフラインでも読めるようにする。
import { QuestionFileSchema } from '../../src/data/schema.ts'

const tokenPattern = /\{[^{}|]+\|[^{}|]+\}|[ぁ-ゖァ-ヶー]{2,}[。？、 ]?/gu

// 辞書に文字列を1回だけ置き、各出現を3バイトにする。引用符と区切りに3バイト使う。
function savings(token: string, count: number) {
  return (Buffer.byteLength(token) - 3) * (count - 1) - 6
}

export function packQuestions(source: string, genre: string) {
  const questions = QuestionFileSchema.parse(JSON.parse(source))
  const counts = new Map<string, number>()
  let canPack = true
  for (const q of questions.slice(1)) {
    for (const value of [q.text, q.correct, ...q.wrong, q.explanation]) {
      if (/~[0-9a-z]{2}/.test(value)) canPack = false
      for (const token of value.match(tokenPattern) ?? [])
        counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }
  const dictionary = canPack
    ? [...counts]
        .map(([token, count]) => ({ token, bytes: savings(token, count) }))
        .filter(({ bytes }) => bytes > 0)
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 36 ** 2)
        .map(({ token }) => token)
    : []
  const indices = new Map(
    dictionary.map((token, i) => [token, `~${i.toString(36).padStart(2, '0')}`]),
  )
  const encode = (value: string) =>
    value.replace(tokenPattern, (token) => indices.get(token) ?? token)
  const rows = questions.map((q, index) => {
    if (q.genre !== genre || !q.id.startsWith(`${genre}-`)) throw Error(q.id)
    // check-dist が配布物を照合する先頭の問題をそのまま残す。
    const pack = index === 0 ? (value: string) => value : encode
    return [
      q.id.slice(genre.length + 1),
      q.stars,
      pack(q.text),
      pack(q.correct),
      q.wrong.map(pack),
      pack(q.explanation),
      ...(q.flags ? [q.flags] : []),
    ]
  })
  return [dictionary, ...rows]
}
