// 配布時だけ短縮した行を元に戻し、開発時と同じ parseContent の検証に渡す。
export function unpackQuestions(file: unknown, genre: string): unknown {
  if (!Array.isArray(file) || !Array.isArray(file[0])) return file
  return file.map(([suffix, stars, text, correct, wrong, explanation, flags]) => ({
    id: `${genre}-${suffix}`,
    genre,
    stars,
    text,
    correct,
    wrong,
    explanation,
    ...(flags === undefined ? {} : { flags }),
  }))
}
