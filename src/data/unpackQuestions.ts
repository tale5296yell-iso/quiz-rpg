// 配布用の辞書と行を元に戻し、開発時と同じ parseContent の検証に渡す。
export function unpackQuestions(file: unknown, genre: string): unknown {
  if (!Array.isArray(file) || !Array.isArray(file[0])) return file
  const [dictionary, ...rows] = file
  return rows.map(([suffix, stars, text, correct, wrong, explanation, flags], index) => {
    const read = (value: string): string =>
      index && dictionary.length
        ? value.replace(/~([0-9a-z]{2})/g, (_, id) => dictionary[Number.parseInt(id, 36)])
        : value
    return {
      id: `${genre}-${suffix}`,
      genre,
      stars,
      text: read(text),
      correct: read(correct),
      wrong: wrong.map(read),
      explanation: read(explanation),
      ...(flags === undefined ? {} : { flags }),
    }
  })
}
