// art.json の書き方（pnpm art が aspect を書くとき）。src/data の JSON は Biome の整形の外なので、ここで形を決める。
// 2字下げ。数や文字だけの配列（座標の点など）は1行にまとめて、読みやすくする。

export function formatCatalogJson(value: unknown): string {
  const text = JSON.stringify(value, null, 2)
  const compact = text.replace(/\[\s*([^[\]{}]*?)\s*\]/g, (_all, inner: string) =>
    inner.trim() === '' ? '[]' : `[${inner.split(/,\s*/).join(', ')}]`,
  )
  return `${compact}\n`
}
