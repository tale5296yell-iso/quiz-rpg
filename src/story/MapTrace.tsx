// 地図の夜：お父さんの指がたどった道に、光の線が残る（2026-12-15、いその決定）。
// 結末で小箱が開くときの「下から上まで光の道が通る」（story.md 9章）の前ぶれ。
// 線は地図の絵と同じ大きさの SVG にして、絵と同じ寄り（transform）・切り方（object-position）で重ねる。

import type { CSSProperties } from 'react'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'

/** 地図の絵（story-map-night。1125×2000）の上の、家からてっぺんの雲までの道 */
const ROAD: readonly (readonly [number, number])[] = [
  [370, 1056],
  [450, 1084],
  [550, 1070],
  [580, 996],
  [520, 944],
  [534, 884],
  [570, 824],
  [542, 744],
  [550, 664],
  [530, 584],
  [560, 500],
]
/** 線が家からてっぺんまで伸びきるまで（秒） */
const DRAW_S = 3.2

function traceSvg(animated: boolean): string {
  const d = ROAD.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
  const grow = animated
    ? `stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur="${DRAW_S}s" begin="0.6s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.3 1"/></path>`
    : '/>'
  const path = (width: number, color: string, extra: string) =>
    `<path d="${d}" pathLength="1" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}${grow}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1125 2000"><defs><filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>${path(34, '#ffc23a', 'opacity="0.9" filter="url(#g)" ')}${path(8, '#ffeaa0', '')}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const ANIMATED = traceSvg(true)
const STILL = traceSvg(false)

/** 絵（st-page-art）と同じ style を受け取って、真上に重ねる */
export function MapTrace({ style }: { readonly style: CSSProperties | undefined }) {
  const reduced = useReducedMotion()
  return (
    <img
      className="st-page-art st-trace"
      src={reduced ? STILL : ANIMATED}
      alt=""
      draggable={false}
      style={style}
    />
  )
}
