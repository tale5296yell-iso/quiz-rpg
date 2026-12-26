// 配布用のJSONだけ、全問で反復するキーとジャンル名を省く。IDの数字部分は先頭の0もそのまま残す。
import { QuestionFileSchema } from '../../src/data/schema.ts'

export function packQuestions(source: string, genre: string) {
  return QuestionFileSchema.parse(JSON.parse(source)).map((q) => {
    if (q.genre !== genre || !q.id.startsWith(`${genre}-`)) throw Error(q.id)
    return [
      q.id.slice(genre.length + 1),
      q.stars,
      q.text,
      q.correct,
      q.wrong,
      q.explanation,
      ...(q.flags ? [q.flags] : []),
    ]
  })
}
