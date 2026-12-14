// 冒険の地図の雲の海（いその決定 2026-12-14）：まだ地図を持っていない土地を、全部 雲でおおう。
// 錠のついた紋章は雲の上に浮かび、てっぺんの城だけが雲の上にのぞく。新しい土地をひらくと、その土地の分の雲だけが左右へ割れる。
// 雲の並びは地図の場所で決まり、いつも同じ（ひらく前と後で、残る雲は動かない）。長さは地図の幅を 1 とした単位。

import { nextFloat, seedRng } from '../../game/random.ts'
import type { MapLayout, SpotView } from './mapView.ts'

/** 雲1つ（x・y は真ん中、w は幅。art は雲の絵の番号） */
export type Puff = {
  readonly key: string
  readonly x: number
  readonly y: number
  readonly w: number
  readonly flip: boolean
  readonly art: number
}

export type CloudSea = {
  /** 雲の海の下の端 */
  readonly edge: number
  readonly puffs: readonly Puff[]
  /** 雲の上にのぞく、てっぺんの城の真ん中 */
  readonly peak: readonly [number, number] | null
}

/** 雲の絵の縦横の比 */
export const PUFF_ASPECT = 2.15
/** 雲の段の間・1段の数 */
const ROW_GAP = 0.15
const PER_ROW = 2
/** 雲の幅（いちばん小さい・大きい） */
const PUFF_W = [0.68, 0.96] as const
/** 雲の下が、海の端からはみ出してよい長さ */
const SPILL = 0.05
/** 城の真ん中は、入り口の目印からどれだけ上か。城のまわりで雲を置かない広さ（横・縦の半分） */
const PEAK_UP = 0.17
const PEAK_HALF = [0.14, 0.17] as const
/** 雲の絵のうち、濃く見える所の割合（城に重なるかを見る） */
const SOLID = 0.8

/** 雲の海の下の端：まだ行けない最初の入り口と、その手前の入り口の真ん中。全部ひらけていれば null */
function seaEdge(spots: readonly SpotView[], layout: MapLayout): number | null {
  const i = spots.findIndex((s) => s.marks.locked)
  const y = spots[i]?.pos?.[1]
  if (y === undefined) return null
  const below = spots[i - 1]?.pos?.[1] ?? 1
  return ((y + below) / 2) * layout.height
}

/** 地図の全体に並べる雲（上の段から。下の段ほど手前） */
function allPuffs(height: number): Puff[] {
  return Array.from({ length: Math.ceil(height / ROW_GAP) + 1 }, (_, row) => {
    let rng = seedRng(500 + row * 31)
    const roll = () => {
      const [value, next] = nextFloat(rng)
      rng = next
      return value
    }
    return Array.from({ length: PER_ROW }, (_, col) => ({
      key: `${row}-${col}`,
      x: (col + (row % 2 === 0 ? 0.2 : 0.7)) / PER_ROW + (roll() - 0.5) * 0.22,
      y: (row + (roll() - 0.5) * 0.5) * ROW_GAP,
      w: PUFF_W[0] + (PUFF_W[1] - PUFF_W[0]) * roll(),
      flip: roll() < 0.5,
      art: roll() < 0.5 ? 0 : 1,
    }))
  }).flat()
}

export function cloudSea(spots: readonly SpotView[], layout: MapLayout): CloudSea | null {
  const edge = seaEdge(spots, layout)
  if (edge === null) return null
  const top = spots.at(-1)
  const peak =
    top === undefined || top.pos === null || !top.marks.locked
      ? null
      : ([top.pos[0], top.pos[1] * layout.height - PEAK_UP] as const)
  const puffs = allPuffs(layout.height).filter((p) => {
    const half = p.w / PUFF_ASPECT / 2
    if (p.y + half > edge + SPILL) return false
    return (
      peak === null ||
      Math.abs(p.x - peak[0]) > PEAK_HALF[0] + (p.w / 2) * SOLID ||
      Math.abs(p.y - peak[1]) > PEAK_HALF[1] + half * SOLID
    )
  })
  return { edge, puffs, peak }
}

/** ひらくときに割れて消える雲（前にあって、今はない） */
export function partingPuffs(before: CloudSea | null, now: CloudSea | null): readonly Puff[] {
  if (before === null) return []
  const rest = new Set(now?.puffs.map((p) => p.key))
  return before.puffs.filter((p) => !rest.has(p.key))
}

/** 札（「？？？」と「まだ 行けない」）を出さない入り口：まだ行けない所のうち、次の1つより先 */
export function isFar(spots: readonly SpotView[], id: string): boolean {
  const next = spots.findIndex((s) => s.marks.locked)
  return next >= 0 && spots.findIndex((s) => s.id === id) > next
}
