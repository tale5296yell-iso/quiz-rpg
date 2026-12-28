import type { Area } from '../../data/schema.ts'

// 本番はおもちゃの国まで。空の神殿から先を休止する。仮公開も同じビルドなので配信元で区別する。
// 復旧時は空の配列に戻す。コンテンツ自体を削ると読込時の修復で冒険の続きが失われる。
export function pausedAreaIds(areas: readonly Area[], origin: string): readonly string[] {
  if (origin !== 'https://shitteru-quest.kondate-home.workers.dev') return []
  const toyland = areas.find((area) => area.id === 'toyland')
  return toyland ? areas.filter((area) => area.order > toyland.order).map((area) => area.id) : []
}
