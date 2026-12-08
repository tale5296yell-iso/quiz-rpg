// 地図の絵の上の動き（ユーザーの要望：タイトルと同じく、地図にも演出を。「まだ地味で、ほぼ静止画に見える」との指摘で増やした）。
// 位置は地図の絵（world-map）の幅・高さに対する割合。絵の枠（PlacedArt）の中に置くので、絵と一緒に動く。
// 地図ぜんたいが動いて見えるもの（雲の影・光の帯）と、目印ごとの動き（煙・滝・雪・灯台・波・塔の光・葉）を重ねる。
// 動かすのは transform と opacity だけ（map.css。tests/monster-art-css.test.ts が検査する）。動きを減らす設定では出さない。
// 押せるものの上には重ねない（pointer-events: none）。

import type { CSSProperties } from 'react'

type Spot = readonly [x: number, y: number, delay: number]

/** 煙突の先（工場） */
const SMOKE: readonly Spot[] = [
  [0.152, 0.345, 0],
  [0.195, 0.33, 1.4],
]
/** 川と海のきらめき */
const GLINTS: readonly Spot[] = [
  [0.47, 0.385, 0],
  [0.63, 0.325, 1.1],
  [0.56, 0.36, 2.0],
  [0.42, 0.405, 0.4],
  [0.6, 0.445, 1.6],
  [0.26, 0.515, 2.3],
  [0.12, 0.47, 0.9],
  [0.38, 0.535, 1.3],
  [0.55, 0.555, 0.6],
  [0.5, 0.6, 2.7],
  [0.66, 0.655, 1.8],
  [0.78, 0.64, 0.2],
  [0.36, 0.725, 2.9],
  [0.95, 0.745, 0.3],
  [0.88, 0.7, 2.1],
  [0.9, 0.86, 1.5],
  [0.8, 0.935, 2.6],
  [0.96, 0.9, 0.8],
]
/** 滝（白いしぶきが光る） */
const FALLS: readonly Spot[] = [
  [0.685, 0.25, 0],
  [0.085, 0.29, 0.8],
  [0.15, 0.275, 1.6],
]
/** 滝の流れ（上から落ちる白い筋。x、上端の y、下端の y） */
const STREAMS: readonly (readonly [x: number, top: number, bottom: number])[] = [
  [0.675, 0.225, 0.29],
  [0.075, 0.245, 0.33],
  [0.16, 0.24, 0.315],
]
/** 光るもの（塔の玉・灯台・洞窟の水晶・洞窟の松明） */
const GLOWS: readonly (readonly [x: number, y: number, delay: number, kind: string])[] = [
  [0.835, 0.148, 0, 'orb'],
  [0.862, 0.858, 0.5, 'beacon'],
  [0.705, 0.79, 0.2, 'crystal'],
  [0.84, 0.78, 1.3, 'crystal'],
  [0.668, 0.735, 0, 'torch'],
  [0.808, 0.735, 0.4, 'torch'],
]
/** 森の蛍 */
const FIREFLIES: readonly Spot[] = [
  [0.1, 0.8, 0],
  [0.3, 0.83, 1.2],
  [0.42, 0.88, 2.4],
  [0.18, 0.92, 3.1],
  [0.06, 0.9, 1.7],
  [0.36, 0.95, 0.6],
  [0.24, 0.76, 2.9],
]
/** 雪の村に降る雪（x、遅れ、落ちる時間） */
const SNOW: readonly (readonly [x: number, delay: number, duration: number])[] = [
  [0.05, 0, 5.2],
  [0.12, 2.1, 6.4],
  [0.2, 0.9, 5.8],
  [0.28, 3.3, 6.9],
  [0.35, 1.5, 5.4],
  [0.43, 4.0, 6.1],
  [0.5, 0.4, 7.0],
  [0.57, 2.7, 5.6],
  [0.64, 1.1, 6.6],
  [0.71, 3.8, 5.9],
  [0.78, 0.2, 6.3],
  [0.85, 2.4, 5.5],
  [0.92, 1.8, 6.8],
  [0.97, 4.4, 6.0],
]
/** 森に舞い落ちる葉（x、上端の y、遅れ） */
const LEAVES: readonly Spot[] = [
  [0.06, 0.72, 0],
  [0.2, 0.71, 3.2],
  [0.33, 0.73, 1.6],
  [0.44, 0.72, 5.0],
  [0.13, 0.75, 6.6],
]
/** 塔の玉から立ちのぼる光の粒（遅れ） */
const ORB_MOTES = [0, 0.8, 1.6, 2.4] as const
/** 空の神殿のまわりを漂う雲（x、y、幅、遅れ） */
const MIST: readonly (readonly [x: number, y: number, w: number, delay: number])[] = [
  [0.0, 0.2, 0.3, 0],
  [0.22, 0.27, 0.34, -6],
  [0.36, 0.17, 0.24, -11],
]

const at = ([x, y, delay]: Spot): CSSProperties => ({
  left: `${x * 100}%`,
  top: `${y * 100}%`,
  animationDelay: `${delay}s`,
})

export function MapAmbient() {
  return (
    <div className="map-ambient" aria-hidden="true">
      {/* 地図ぜんたい：雲の影と、斜めに流れる光の帯 */}
      <i className="map-shade map-shade-1" />
      <i className="map-shade map-shade-2" />
      <i className="map-shade map-shade-3" />
      <i className="map-sweep" />
      <i className="map-rainbow" />
      {MIST.map(([x, y, w, delay]) => (
        <i
          key={`m${x}`}
          className="map-mist"
          style={{
            left: `${x * 100}%`,
            top: `${y * 100}%`,
            width: `${w * 100}%`,
            animationDelay: `${delay}s`,
          }}
        />
      ))}
      {SMOKE.map((s) => (
        <span
          key={`s${s[0]}`}
          className="map-smoke"
          style={
            { left: `${s[0] * 100}%`, top: `${s[1] * 100}%`, '--d': `${s[2]}s` } as CSSProperties
          }
        >
          <i />
          <i />
          <i />
        </span>
      ))}
      {STREAMS.map(([x, top, bottom]) => (
        <span
          key={`st${x}`}
          className="map-stream"
          style={{
            left: `${x * 100}%`,
            top: `${top * 100}%`,
            height: `${(bottom - top) * 100}%`,
          }}
        >
          <i />
          <i />
          <i />
        </span>
      ))}
      {FALLS.map((s) => (
        <i key={`f${s[0]}`} className="map-fall" style={at(s)} />
      ))}
      {GLINTS.map((s) => (
        <i key={`g${s[0]}-${s[1]}`} className="map-glint" style={at(s)} />
      ))}
      {/* 海の波の光 */}
      <i className="map-wave map-wave-1" />
      <i className="map-wave map-wave-2" />
      <i className="map-wave map-wave-3" />
      {/* 灯台の光の筋 */}
      <i className="map-beam" />
      {GLOWS.map(([x, y, delay, kind]) => (
        <i key={`l${x}-${y}`} className={`map-glow map-glow-${kind}`} style={at([x, y, delay])} />
      ))}
      {ORB_MOTES.map((delay) => (
        <i key={`o${delay}`} className="map-orb-mote" style={{ animationDelay: `${delay}s` }} />
      ))}
      {/* 雪の村に降る雪 */}
      <span className="map-snow">
        {SNOW.map(([x, delay, duration]) => (
          <i
            key={`sn${x}`}
            style={{
              left: `${x * 100}%`,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
            }}
          />
        ))}
      </span>
      {FIREFLIES.map((s) => (
        <i key={`ff${s[0]}-${s[1]}`} className="map-firefly" style={at(s)} />
      ))}
      {LEAVES.map((s) => (
        <i key={`lf${s[0]}`} className="map-leaf" style={at(s)} />
      ))}
      <i className="map-cloud map-cloud-1" />
      <i className="map-cloud map-cloud-2" />
      <span className="map-birds">
        <i />
        <i />
        <i />
      </span>
      <span className="map-birds map-birds-2">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}
