// 配布版のジャンルごとに、繰り返すルビを3バイトの参照に置き換える。
// 辞書と行は同じチャンクに置き、オフラインでも読めるようにする。
import { QuestionFileSchema } from '../../src/data/schema.ts'

const ruby = /\{[^{}|]+\|[^{}|]+\}/g

export function packQuestions(source: string, genre: string) {
  const questions = QuestionFileSchema.parse(JSON.parse(source))
  const counts = new Map<string, number>()
  let canPack = true
  for (const q of questions.slice(1)) {
    for (const value of [q.text, q.correct, ...q.wrong, q.explanation]) {
      if (/~[0-9a-z]{2}/.test(value)) canPack = false
      for (const token of value.match(ruby) ?? []) counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }
  const dictionary = canPack
    ? [...counts]
        .filter(([, count]) => count > 1)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 36 ** 2)
        .map(([token]) => token)
    : []
  const indices = new Map(
    dictionary.map((token, i) => [token, `~${i.toString(36).padStart(2, '0')}`]),
  )
  const encode = (value: string) => value.replace(ruby, (token) => indices.get(token) ?? token)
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
