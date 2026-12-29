import type { Area } from '../../data/schema.ts'

// 本番は闇の森まで。魔王の城だけ休止する。仮公開も同じビルドなので配信元で区別する。
// 復旧時は空の配列に戻す。コンテンツ自体を削ると読込時の修復で冒険の続きが失われる。
export function pausedAreaIds(areas: readonly Area[], origin: string): readonly string[] {
  if (origin !== 'https://shitteru-quest.kondate-home.workers.dev') return []
  return areas.filter((area) => area.id === 'castle').map((area) => area.id)
}
