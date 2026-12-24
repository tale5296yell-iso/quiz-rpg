// v11（72面）→ v12（92面）の固定対応表。これ以降の調整で書き換えない。
// 新しい面番号の位置に、旧版でその面に出た通常の敵の数を置く。0 は追加面。
// 旧版で開始した挑戦の修復と、進行・記録の番号の変換で同じ表を使う。
const counts: ReadonlyMap<string, readonly number[]> = new Map([
  ['forest', [2, 2, 3, 0, 3, 4]],
  ['cave', [2, 0, 3, 3, 4, 4]],
  ['ruins', [3, 3, 3, 0, 4, 4]],
  ['fruit', [3, 3, 0, 3, 4, 4]],
  ['snow', [4, 0, 4, 4, 4, 0, 4, 4]],
  ['festival', [4, 0, 4, 4, 4, 0, 4, 4]],
  ['factory', [4, 4, 4, 0, 4, 4, 0, 4]],
  ['observatory', [4, 4, 0, 4, 4, 0, 4, 4]],
  ['library', [4, 0, 4, 4, 4, 0, 4, 4, 4]],
  ['volcano', [4, 4, 0, 4, 4, 4, 0, 4, 4]],
  ['seatemple', [4, 4, 0, 4, 4, 0, 4, 4, 4]],
  ['toyland', [4, 4, 0, 4, 4, 0, 4, 4, 4]],
])

/** 旧面番号から新面番号へ。範囲外の番号も追加分ずらし、修復時に実在する面と混同しない。 */
export function legacyStageIndex(areaId: string, oldIndex: number): number | undefined {
  const row = counts.get(areaId)
  if (row === undefined) return undefined
  let index = oldIndex
  for (const [position, count] of row.entries()) {
    if (position > index) break
    if (count === 0) index++
  }
  return Math.min(index, Number.MAX_SAFE_INTEGER)
}

/** 旧版の挑戦の長さ。新規の面や修行に旧版の印が付いていれば不正。 */
export function legacyStageCount(areaId: string, index: number | null): number | undefined {
  if (index === null) return undefined
  const count = counts.get(areaId)?.[index]
  return count === 0 ? undefined : count
}
