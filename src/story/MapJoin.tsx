// もらった地図の紙を、いまの地図につなげる（M22。いその指摘 2026-12-14）。地図の絵の上に重ね、地図といっしょに動く。
// 紙が手元から上がってくる → 少し止まって、新しい土地が見える → 破れ目が ぴたっとかみ合う → 道に光が順に灯る → 紙のふちが地図になじむ。
// 終わると地図の画面が「道が つながった！」と土地の名前を出す。時間は mapJoin.ts の JOIN_MS、見た目は story.css の .mj。

import { type CSSProperties, useEffect, useRef } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { STORY_LABEL } from '../text/story.ts'
import { MapTiles } from '../ui/screens/map/MapTiles.tsx'
import type { MapJoinProps } from '../ui/story/types.ts'
import { JOIN_MS, joinView, type Point, TEAR } from './mapJoin.ts'
import { playCue, prepareCues } from './sound.ts'

/** ［地図を つなげる］の勢いの連打で、演出を飛ばさない時間（ミリ秒） */
const HOLD_MS = 900

export function MapJoin({ backdrop, layout, spots, areaId, width, onDone }: MapJoinProps) {
  const done = useRef(onDone)
  done.current = onDone
  const startedAt = useRef(0)
  useEffect(() => {
    startedAt.current = performance.now()
    prepareCues(['paper', 'snap', 'glint'])
    const timers = [
      window.setTimeout(() => playCue('paper'), JOIN_MS.rise),
      window.setTimeout(() => playCue('snap'), JOIN_MS.touch),
      window.setTimeout(() => playCue('glint'), JOIN_MS.road),
      window.setTimeout(() => done.current(), JOIN_MS.end),
    ]
    return () => {
      for (const t of timers) window.clearTimeout(t)
    }
  }, [])

  const view = joinView(backdrop, layout, spots, areaId)
  if (view === null) return null
  const height = layout.height * width
  const { piece, owned } = view
  // 紙の箱は、破れ目のギザギザの分だけ上下に広く取る
  const boxTop = Math.max(0, piece.top * height - TEAR * width)
  const boxHeight = piece.bottom * height + TEAR * width - boxTop
  const path = (points: readonly Point[]) =>
    points
      .map(
        ([x, y], i) => `${i === 0 ? 'M' : 'L'}${(x * width).toFixed(1)} ${(y * width).toFixed(1)}`,
      )
      .join('')
  const clip = (points: readonly Point[]): CSSProperties => ({
    clipPath: `polygon(${points.map(([x, y]) => `${(x * width).toFixed(1)}px ${(y * width - boxTop).toFixed(1)}px`).join(',')})`,
  })
  const lightGap = (JOIN_MS.melt - JOIN_MS.road) / Math.max(1, view.lights.length)
  return (
    <div className="mj">
      <svg className="mj-under" width={width} height={height} aria-hidden="true">
        {/* もう持っている紙だけ明るく残して、まわりを暗くする */}
        <path
          className="mj-dim"
          fillRule="evenodd"
          d={`M0 0H${width}V${height}H0Z${owned.map((p) => `${path(p.outline)}Z`).join('')}`}
        />
        {owned.map((p) => (
          <path
            key={p.top}
            className="mj-owned"
            fillRule="evenodd"
            d={`${path(p.outline)}Z${path(p.picture)}Z`}
          />
        ))}
      </svg>
      <div className="mj-rise" style={{ top: boxTop, height: boxHeight }} aria-hidden="true">
        <div className="mj-dock">
          <span className="mj-shadow" style={clip(piece.outline)} />
          <span className="mj-paper" style={clip(piece.outline)} />
          <div className="mj-picture" style={clip(piece.picture)}>
            <div className="mj-tiles" style={{ top: -boxTop, width, height }}>
              <MapTiles layout={layout} width={width} focusY={piece.bottom} />
            </div>
            <span className="mj-tint" />
          </div>
        </div>
      </div>
      <svg className="mj-under" width={width} height={height} aria-hidden="true">
        <path className="mj-seam-glow" d={path(piece.seam)} />
        <path className="mj-seam" d={path(piece.seam)} />
      </svg>
      <span className="mj-spark" style={{ top: piece.bottom * height }} />
      {view.lights.map(([x, y], i) => (
        <i
          key={`${x} ${y}`}
          className="mj-light"
          style={{
            left: `${x * 100}%`,
            top: y * height,
            animationDelay: `${JOIN_MS.road + i * lightGap}ms`,
          }}
        />
      ))}
      <button
        type="button"
        className="mj-tap"
        aria-label={toPlainText(STORY_LABEL.next)}
        onClick={() => {
          if (performance.now() - startedAt.current >= HOLD_MS) done.current()
        }}
      />
    </div>
  )
}
