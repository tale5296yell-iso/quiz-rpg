import type { Area } from '../../data/schema.ts'

// 描き直しの間だけ、本番の図書館から先を休止する。仮公開も同じビルドなので配信元で区別する。
// 復旧時は空の配列に戻す。コンテンツ自体を削ると読込時の修復で冒険の続きが失われる。
export function pausedAreaIds(areas: readonly Area[], origin: string): readonly string[] {
  if (origin !== 'https://shitteru-quest.kondate-home.workers.dev') return []
  const library = areas.find((area) => area.id === 'library')
  return library ? areas.filter((area) => area.order >= library.order).map((area) => area.id) : []
}
