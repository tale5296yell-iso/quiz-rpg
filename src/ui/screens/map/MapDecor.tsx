// 地図の上の飾り（M14 の D13・D15）：行けない所を覆う雲・たどった道・
// 出会ったモンスター・絵の上の小さな動き。どれも押せない（押すのは入り口の看板）。動きは transform と opacity だけ。
// 位置は地図全体の割合（0〜1）。判断は mapView（純粋関数）。

import type { CSSProperties } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog, MapAmbient, Monster } from '../../../data/schema.ts'
import { MonsterArt } from '../../components/MonsterArt.tsx'

type Pos = readonly [number, number]

const at = (pos: Pos): CSSProperties => ({ left: `${pos[0] * 100}%`, top: `${pos[1] * 100}%` })

/** 雲の丸（viewBox 200×110）。左の半分と右の半分に分け、晴れるときに左右へ割れる */
const CLOUD_LEFT = [
  [32, 72, 26],
  [60, 50, 30],
  [96, 40, 34],
  [62, 84, 26],
  [100, 80, 30],
] as const
const CLOUD_RIGHT = [
  [136, 46, 30],
  [166, 66, 27],
  [140, 84, 27],
  [180, 84, 20],
] as const

function CloudHalf({
  circles,
  side,
}: {
  readonly circles: typeof CLOUD_LEFT | typeof CLOUD_RIGHT
  readonly side: 'l' | 'r'
}) {
  return (
    <g className={`cloud-${side}`}>
      {circles.map(([cx, cy, r]) => (
        <circle key={`o${cx}-${cy}`} cx={cx} cy={cy} r={r + 2.5} fill="#7d8ea8" />
      ))}
      {circles.map(([cx, cy, r]) => (
        <circle key={`f${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="url(#gCloud)" />
      ))}
      {circles.map(([cx, cy, r]) => (
        <circle
          key={`h${cx}-${cy}`}
          cx={cx - r * 0.25}
          cy={cy - r * 0.3}
          r={r * 0.45}
          fill="#fff"
          opacity=".55"
        />
      ))}
    </g>
  )
}

/** 行けない入り口の目印を覆う雲（M14 の D13）。parting で左右に割れて晴れる */
export function MapCloud({
  pos,
  index,
  parting,
  src,
}: {
  readonly pos: Pos
  readonly index: number
  readonly parting: boolean
  /** 雲の絵（いそが Gemini で描いた絵。M14 の D13）。なければ SVG の雲 */
  readonly src: string | null
}) {
  const classes = `map-cloud map-cloud-v${index % 3} ${index % 2 === 1 ? 'map-cloud-flip' : ''} ${parting ? 'map-cloud-part' : ''}`
  if (src !== null)
    // 同じ絵を左半分と右半分に切って重ねる（晴れるとき、左右に割れて動く）
    return (
      <div className={`${classes} map-cloud-art`} style={at(pos)} aria-hidden="true">
        <span className="map-cloud-inner">
          <img src={src} alt="" className="map-cloud-img cloud-l" draggable={false} />
          <img src={src} alt="" className="map-cloud-img cloud-r" draggable={false} />
        </span>
      </div>
    )
  return (
    <div className={classes} style={at(pos)} aria-hidden="true">
      <svg viewBox="0 0 200 116" className="map-cloud-svg" aria-hidden="true">
        <ellipse cx="104" cy="108" rx="86" ry="8" fill="#1c2840" opacity=".22" />
        <CloudHalf circles={CLOUD_LEFT} side="l" />
        <CloudHalf circles={CLOUD_RIGHT} side="r" />
      </svg>
    </div>
  )
}

/** 雲の色（上が白く、下が青み）。地図に1つだけ置く */
export function MapDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <linearGradient id="gCloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset=".6" stopColor="#f1f4f8" />
          <stop offset="1" stopColor="#cfdbe8" />
        </linearGradient>
        {/* 錠の真ちゅう（つると本体で同じ色。M14 の実機の指摘） */}
        <linearGradient id="gLock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a6" />
          <stop offset=".45" stopColor="#f0bf4c" />
          <stop offset="1" stopColor="#b77a1e" />
        </linearGradient>
        <linearGradient
          id="gLockShackle"
          x1="0"
          y1="18"
          x2="0"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#ffe3a0" />
          <stop offset="1" stopColor="#d9a23a" />
        </linearGradient>
        <linearGradient id="gShine" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/** たどった道（金の点線）。点は地図全体の割合 */
export function MapRoads({
  roads,
  heightRatio,
}: {
  readonly roads: readonly (readonly Pos[])[]
  readonly heightRatio: number
}) {
  const shown = roads.filter((r) => r.length >= 2)
  if (shown.length === 0) return null
  const h = heightRatio * 1000
  const points = (road: readonly Pos[]) =>
    road.map(([x, y]) => `${(x * 1000).toFixed(1)},${(y * h).toFixed(1)}`).join(' ')
  return (
    <svg
      className="map-roads"
      viewBox={`0 0 1000 ${h.toFixed(1)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {shown.map((road) => (
        <g key={points(road)}>
          <polyline className="map-road-shade" points={points(road)} />
          <polyline className="map-road" points={points(road)} />
        </g>
      ))}
    </svg>
  )
}

/** 入り口のそばで跳ねる、出会ったモンスター（M14 の D15） */
export function MapCritters({
  critters,
  catalog,
}: {
  readonly critters: readonly { readonly pos: Pos; readonly monster: Monster }[]
  readonly catalog: ArtCatalog
}) {
  return (
    <>
      {critters.map(({ pos, monster }, i) => (
        <span
          key={monster.id}
          className="map-critter"
          style={{ ...at(pos), animationDelay: `${i * -0.55}s` }}
          aria-hidden="true"
        >
          <MonsterArt art={monster.art} catalog={catalog} label={toPlainText(monster.name)} still />
        </span>
      ))}
    </>
  )
}

/** 絵の上の小さな動き（煙・きらめき・灯り・鳥。M14 の D15） */
/** 粒を舞わせる動きの、粒の数と1回の長さ（秒） */
const PARTICLES: Partial<
  Record<MapAmbient['kind'], { readonly count: number; readonly sec: number }>
> = {
  snow: { count: 14, sec: 6 },
  embers: { count: 12, sec: 3.2 },
  leaves: { count: 5, sec: 7 },
  petals: { count: 6, sec: 6.5 },
  bubbles: { count: 6, sec: 4.5 },
  confetti: { count: 9, sec: 5 },
  fireflies: { count: 7, sec: 5.5 },
  motes: { count: 7, sec: 5 },
}

/** 粒の並び（乱数を使わず、番号から散らす。描き直しても同じ） */
function particleStyle(i: number, count: number, sec: number): CSSProperties {
  return {
    left: `${((i * 37 + 11) % 97) + 1.5}%`,
    top: `${((i * 53 + 23) % 80) + 10}%`,
    animationDuration: `${(sec * (0.8 + ((i * 7) % 5) * 0.1)).toFixed(2)}s`,
    animationDelay: `${(-(sec * i) / count).toFixed(2)}s`,
  }
}

export function MapAmbientLayer({
  items,
}: {
  readonly items: readonly { readonly pos: Pos; readonly kind: MapAmbient['kind'] }[]
}) {
  return (
    <>
      {items.map(({ pos, kind }, i) => {
        const fx = PARTICLES[kind]
        if (fx !== undefined)
          return (
            <span
              key={`${kind}-${pos[0]}-${pos[1]}`}
              className={`amb-fx amb-${kind}`}
              style={at(pos)}
              aria-hidden="true"
            >
              {Array.from({ length: fx.count }, (_, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 粒は番号で決まり、並びは変わらない
                <i key={n} style={particleStyle(n, fx.count, fx.sec)} />
              ))}
            </span>
          )
        return (
          <span
            key={`${kind}-${pos[0]}-${pos[1]}`}
            className={`amb amb-${kind}`}
            style={{ ...at(pos), animationDelay: `${(i % 5) * -0.7}s` }}
            aria-hidden="true"
          >
            {kind === 'smoke' ? (
              <>
                <i />
                <i />
                <i />
              </>
            ) : kind === 'birds' ? (
              <svg viewBox="0 0 40 16" aria-hidden="true">
                <path d="M2 9q5-6 9 0q4-6 9 0M22 5q4-4 7 0q3-4 7 0" />
              </svg>
            ) : kind === 'sparkle' ? (
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 0l2 8 8 2-8 2-2 8-2-8-8-2 8-2Z" />
              </svg>
            ) : null}
          </span>
        )
      })}
    </>
  )
}
