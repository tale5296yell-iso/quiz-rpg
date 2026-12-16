// 1枚に何体も描いた絵（ザコの3体並び。v0.3 の M16 の前倒し）から1体ずつ切り出すための計算。純粋関数。
// 列の境（幅の 1/3・2/3）で機械的に切らず、体と体のすき間（不透明な画素のない縦の列）で分ける。
// 体が列の境をはみ出している絵があるため（docs/art/prompts-v0.3.md 6.1）。

import type { RgbaImage } from './art-image.ts'
import { OPAQUE_ALPHA } from './art-limits.ts'

/** 横の範囲（px。x0 以上 x1 未満） */
export type ColumnRange = readonly [number, number]

/** 縦の列ごとの、不透明な画素（透明度 > OPAQUE_ALPHA）の数（行 yFrom 以上 yTo 未満だけを数える） */
export function opaqueColumns(image: RgbaImage, yFrom = 0, yTo = image.height): number[] {
  const counts = new Array<number>(image.width).fill(0)
  for (let y = Math.max(0, yFrom); y < Math.min(image.height, yTo); y++) {
    for (let x = 0; x < image.width; x++) {
      if ((image.data[(y * image.width + x) * 4 + 3] ?? 0) > OPAQUE_ALPHA) {
        counts[x] = (counts[x] ?? 0) + 1
      }
    }
  }
  return counts
}

/** 左右の端に付いていない、不透明な画素のない列のつながり（すき間）。[x0, x1) */
export function interiorGaps(counts: readonly number[]): ColumnRange[] {
  const gaps: ColumnRange[] = []
  let start = -1
  let seen = false
  for (let x = 0; x <= counts.length; x++) {
    const empty = x < counts.length && (counts[x] ?? 0) === 0
    if (empty && start < 0) start = x
    if (!empty && start >= 0) {
      // 左端から続くすき間（体より左の余白）と、右端まで続くすき間は数えない
      if (seen && x < counts.length) gaps.push([start, x])
      start = -1
    }
    if (x < counts.length && !empty) seen = true
  }
  return gaps
}

/**
 * 体の数（count）に分ける範囲の案。土台・目を閉じた絵など、組の絵すべての列の数を足して、
 * すき間の広いものから count−1 個を選び、その真ん中で分ける。すき間が足りなければ null
 */
export function proposeColumnRanges(
  columns: readonly (readonly number[])[],
  count: number,
): { ranges: ColumnRange[]; gaps: ColumnRange[] } | null {
  const width = columns[0]?.length ?? 0
  const sum = new Array<number>(width).fill(0)
  for (const c of columns) for (let x = 0; x < width; x++) sum[x] = (sum[x] ?? 0) + (c[x] ?? 0)
  const gaps = interiorGaps(sum)
  if (count < 1 || gaps.length < count - 1) return null
  const chosen = [...gaps]
    .sort((a, b) => b[1] - b[0] - (a[1] - a[0]) || a[0] - b[0])
    .slice(0, count - 1)
    .sort((a, b) => a[0] - b[0])
  const cuts = chosen.map(([x0, x1]) => Math.floor((x0 + x1) / 2))
  const edges = [0, ...cuts, width]
  const ranges: ColumnRange[] = []
  for (let i = 0; i < count; i++) ranges.push([edges[i] ?? 0, edges[i + 1] ?? width])
  return { ranges, gaps: chosen }
}

/**
 * 範囲の外を透明にした絵（入力は書き換えない）。below があれば、行 below.y から下は below の範囲を使う
 */
export function clearOutsideColumns(
  image: RgbaImage,
  range: ColumnRange,
  below?: { readonly y: number; readonly range: ColumnRange },
): RgbaImage {
  const data = new Uint8Array(image.data)
  for (let y = 0; y < image.height; y++) {
    const [x0, x1] = below !== undefined && y >= below.y ? below.range : range
    for (let x = 0; x < image.width; x++) {
      if (x < x0 || x >= x1) data[(y * image.width + x) * 4 + 3] = 0
    }
  }
  return { width: image.width, height: image.height, data }
}

/**
 * 範囲の境（絵の端は除く）で、境の左右の列の両方に不透明な画素があれば、その境の x を返す。
 * あれば体を切っている（となりの体の一部が入っているか、この体が欠ける）
 */
export function cutColumns(counts: readonly number[], [x0, x1]: ColumnRange): number[] {
  const crosses = (x: number) => (counts[x - 1] ?? 0) > 0 && (counts[x] ?? 0) > 0
  return [x0, x1].filter((x) => x > 0 && x < counts.length && crosses(x))
}
