// 地図の上の飾り（M14 の D13・D15）：行けない所をおおう雲の海・たどった道・
// 出会ったモンスター・絵の上の小さな動き。どれも押せない（押すのは入り口の看板）。動きは transform と opacity だけ。
// 位置は地図全体の割合（0〜1）。判断は mapView（純粋関数）。

import type { CSSProperties } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog, MapAmbient, Monster } from '../../../data/schema.ts'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { type CloudSea, PUFF_ASPECT, type Puff } from '../../view/cloudSea.ts'

type Pos = readonly [number, number]

/** 城のまわりで、かすみを晴らす半径（地図の幅に対する割合） */
const PEAK_R = 0.34

const at = (pos: Pos): CSSProperties => ({ left: `${pos[0] * 100}%`, top: `${pos[1] * 100}%` })

/**
 * まだ行けない土地をおおう雲の海（並びは cloudSea.ts）。parting は、ひらいた土地の分で、左右へ割れて消える。
 * 雲の絵がなければ、白い かすみだけ
 */
export function CloudSeaLayer({
  sea,
  before,
  parting,
  height,
  urls,
}: {
  readonly sea: CloudSea | null
  /** ひらく前の雲の海（ひらいた直後だけ） */
  readonly before: CloudSea | null
  readonly parting: readonly Puff[]
  /** 地図の高さ（地図の幅を 1 とした単位） */
  readonly height: number
  readonly urls: readonly string[]
}) {
  const down = (y: number) => `${(y / height) * 100}%`
  const puff = (p: Puff, className: string) => {
    const src = urls[p.art % Math.max(1, urls.length)]
    return src === undefined ? null : (
      <span
        key={p.key}
        className={className}
        style={{
          left: `${(p.x - p.w / 2) * 100}%`,
          top: down(p.y - p.w / PUFF_ASPECT / 2),
          width: `${p.w * 100}%`,
        }}
      >
        <img src={src} alt="" className={p.flip ? 'sea-flip' : ''} draggable={false} />
      </span>
    )
  }
  const mist = (s: CloudSea, className: string) => (
    <span
      className={`sea-mist ${className}`}
      style={
        {
          height: down(s.edge),
          ...(s.peak !== null && {
            '--peak-x': `${s.peak[0] * 100}%`,
            '--peak-y': `${(s.peak[1] / s.edge) * 100}%`,
            '--peak-w': `${PEAK_R * 100}%`,
            '--peak-h': `${(PEAK_R / s.edge) * 100}%`,
          }),
        } as CSSProperties
      }
    >
      <i />
    </span>
  )
  if (sea === null && before === null) return null
  return (
    <div className="sea" aria-hidden="true">
      {before === null ? null : mist(before, 'sea-mist-part')}
      {sea === null ? null : mist(sea, '')}
      {sea?.puffs.map((p) => puff(p, 'sea-puff'))}
      {sea === null ? null : <span className="sea-far" style={{ height: down(sea.edge) }} />}
      {parting.map((p) => puff(p, `sea-puff ${p.x < 0.5 ? 'sea-part-l' : 'sea-part-r'}`))}
    </div>
  )
}

/** 錠の色と光。地図に1つだけ置く */
export function MapDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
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
