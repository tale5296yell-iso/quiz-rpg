// もらった地図をつなげる演出の、紙の破れ目と道の光（いその指摘 2026-12-14「紙と紙がつながる演出を」「地図を破った感」）。
// お父さんの縦長の地図は、土地ごとに横へ破って ぬしに預けてある。破れ目は、となりの入り口との真ん中に置くので、
// どの紙にも目印が1つ入り、道がすべての破れ目をまたぐ。となり合う2枚は同じギザギザを使うので、ぴったりかみ合う。

import { nextFloat, seedRng } from '../game/random.ts'
import { type MapBackdrop, type MapLayout, mapPointPos, type SpotView } from '../ui/view/mapView.ts'

/** 演出の時間（ミリ秒）。rise：紙が上がってくる、dock：切れ目へ寄せ始める、touch：合わさる、road：道が灯り始める、melt：紙がなじみ始める、end：終わり */
export const JOIN_MS = {
  rise: 350,
  dock: 2100,
  touch: 2550,
  road: 2850,
  melt: 4000,
  end: 4700,
} as const

/** 紙1枚の上と下（地図の高さに対する割合） */
export type Strip = { readonly top: number; readonly bottom: number }

/** 点（どちらも地図の幅を 1 とした長さ。y は地図のいちばん上から） */
export type Point = readonly [number, number]

export type Paper = Strip & {
  /** 紙の形（上の破れ目を左から右へ、下の破れ目を右から左へ） */
  readonly outline: readonly Point[]
  /** 絵の残っている所。破れ目のそばは、紙の白い地が出る */
  readonly picture: readonly Point[]
  /** 下の破れ目（左から右へ）。ここが前の紙と合わさる */
  readonly seam: readonly Point[]
}

/** 破れ目のギザギザの山の数と、上下の幅（地図の幅に対する割合） */
const TEETH = 46
export const TEAR = 0.022
/** 破れ目に出る紙の白い地の幅（いちばん細い所と太い所）と、左右のふち */
const FRINGE = [0.006, 0.02] as const
const SIDE = 0.01

/**
 * 入り口 i と i+1 の間の破れ目（左から右へ、いつも同じ形）。大きなうねりに、細かいギザギザを重ねる。
 * 紙の白い地は、上の紙では破れ目の上側（up）、下の紙では下側（down）に出る
 */
function tear(i: number, y: number) {
  let rng = seedRng(1000 + i * 77)
  const roll = () => {
    const [value, next] = nextFloat(rng)
    rng = next
    return value
  }
  const phase = roll() * Math.PI * 2
  const fringe = () => FRINGE[0] + (FRINGE[1] - FRINGE[0]) * roll() ** 1.6
  const rows = Array.from({ length: TEETH + 1 }, (_, k) => {
    const end = k === 0 || k === TEETH
    const x = end ? k / TEETH : (k + (roll() - 0.5) * 0.7) / TEETH
    const wave = Math.sin(phase + x * 9) * 0.35 + Math.sin(phase * 2 + x * 21) * 0.2
    // 山の高さも間もそろえない（そろえると、ギザギザばさみで切ったように見える）
    const tooth = (roll() - 0.5) * (0.3 + roll() * 0.9)
    const at = y + (wave + tooth) * TEAR
    return {
      edge: [x, at] as Point,
      up: [x, at - fringe()] as Point,
      down: [x, at + fringe()] as Point,
    }
  })
  return {
    edge: rows.map((r) => r.edge),
    up: rows.map((r) => r.up),
    down: rows.map((r) => r.down),
  }
}

export type JoinView = {
  /** もらった紙 */
  readonly piece: Paper
  /** もう持っている紙。はじまりの森の紙は最後までもらえないので、入れない（16章への伏線） */
  readonly owned: readonly Paper[]
  /** 前の土地から もらった土地への道に灯す光（地図の幅・高さに対する割合。灯る順） */
  readonly lights: readonly (readonly [number, number])[]
}

/** 道に灯す光の間隔（地図の幅に対する割合） */
const LIGHT_STEP = 0.05
/** 入り口の目印の上には灯さない（端から空ける長さ。地図の幅に対する割合。短い道では、道の長さの1割まで） */
const LIGHT_MARGIN = 0.13
const LIGHT_MARGIN_MAX = 0.1

export function joinView(
  backdrop: MapBackdrop,
  layout: MapLayout,
  spots: readonly SpotView[],
  areaId: string,
): JoinView | null {
  const index = spots.findIndex((s) => s.id === areaId)
  const ys = spots.map((s) => s.pos?.[1] ?? null)
  const strip = (i: number): Paper | null => {
    const y = ys[i] ?? null
    const below = ys[i - 1] ?? null
    if (y === null || below === null) return null
    const above = ys[i + 1] ?? null
    const top = above === null ? 0 : (y + above) / 2
    const bottom = (y + below) / 2
    const flat: readonly Point[] = [
      [0, 0],
      [1, 0],
    ]
    const over = above === null ? null : tear(i, top * layout.height)
    const under = tear(i - 1, bottom * layout.height)
    const inside = ([x, at]: Point): Point => [Math.min(1 - SIDE, Math.max(SIDE, x)), at]
    return {
      top,
      bottom,
      outline: [...(over?.edge ?? flat), ...under.edge.toReversed()],
      picture: [...(over?.down ?? flat), ...under.up.toReversed()].map(inside),
      seam: under.edge,
    }
  }
  const piece = index < 1 ? null : strip(index)
  if (piece === null) return null
  const owned = spots.flatMap((_, i) => {
    const s = i >= 1 && i < index ? strip(i) : null
    return s === null ? [] : [s]
  })
  const road = [
    spots[index - 1]?.pos ?? null,
    ...(backdrop.road[index - 1] ?? []).map((p) => mapPointPos(layout, p)),
    spots[index]?.pos ?? null,
  ].filter((p) => p !== null)
  return { piece, owned, lights: lightsOn(road, layout.height) }
}

/** 折れ線の上に、同じ間隔で点を置く（長さは地図の幅を 1 とした単位で測る） */
function lightsOn(
  road: readonly (readonly [number, number])[],
  height: number,
): (readonly [number, number])[] {
  const parts = road.slice(1).flatMap((to, i) => {
    const from = road[i]
    if (from === undefined) return []
    return [{ from, to, length: Math.hypot(to[0] - from[0], (to[1] - from[1]) * height) }]
  })
  const total = parts.reduce((sum, p) => sum + p.length, 0)
  const margin = Math.min(LIGHT_MARGIN, total * LIGHT_MARGIN_MAX)
  const lights: (readonly [number, number])[] = []
  // 端から端まで、きっちり置く（最後の1つが、もらった土地の側に入るように）
  const steps = Math.max(1, Math.round((total - margin * 2) / LIGHT_STEP))
  for (let i = 0; i <= steps; i++) {
    let rest = margin + ((total - margin * 2) * i) / steps
    for (const { from, to, length } of parts) {
      if (rest <= length && length > 0) {
        const t = rest / length
        lights.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t])
        break
      }
      rest -= length
    }
  }
  return lights
}
