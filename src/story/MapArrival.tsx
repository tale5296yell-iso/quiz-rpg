// プロローグの終わりから地図の画面へ（M22。いその指摘 2026-12-14「急にマップ画面が出るのが唐突」）。
// 白い霧が晴れると、地図のいちばん上（てっぺんの側）が見え、世界を見下ろしながら はじまりの森まで下りてきて、名前が出る。
// 地図を動かすのは MapViewport（arrival）。ここは、霧・名前・どこを押しても終わりにする ことだけ。

import { useEffect, useRef } from 'react'
import { backdropFile } from '../data/art.ts'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import { STORY_LABEL } from '../text/story.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import type { MapArrivalProps } from '../ui/story/types.ts'
import { worldMap } from '../ui/view/mapView.ts'
import { ARRIVAL_MS } from '../ui/view/storyView.ts'

/** 霧の雲（地図の雲と同じ絵）の、左・上（％）・幅（％）・流れる向き */
const MIST: readonly (readonly [number, number, number, 1 | -1])[] = [
  [-30, 6, 120, -1],
  [20, 24, 130, 1],
  [-40, 46, 130, -1],
  [10, 66, 130, 1],
]

export function MapArrival({ area, ctx, mode, onDone }: MapArrivalProps) {
  const reduced = useReducedMotion()
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const total = ARRIVAL_MS.hold + (reduced ? 0 : ARRIVAL_MS.glide) + ARRIVAL_MS.name
    const timer = window.setTimeout(() => done.current(), total)
    return () => window.clearTimeout(timer)
  }, [reduced])
  const clouds = (worldMap(ctx.content.art)?.backdrop.clouds ?? []).flatMap((name) => {
    const url = ART_URLS[backdropFile(name)]
    return url === undefined ? [] : [url]
  })
  return (
    <div className="ma">
      <div className="ma-mist" aria-hidden="true">
        {clouds.length === 0
          ? null
          : MIST.map(([left, top, width, to], i) => (
              <img
                key={top}
                className={to === 1 ? 'ma-right' : 'ma-left'}
                src={clouds[i % clouds.length]}
                alt=""
                draggable={false}
                style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}
              />
            ))}
      </div>
      <p
        className="ma-name"
        style={{ animationDelay: `${ARRIVAL_MS.hold + (reduced ? 0 : ARRIVAL_MS.glide) - 300}ms` }}
      >
        <Ruby text={area.name} mode={mode} />
      </p>
      <button
        type="button"
        className="st-tap"
        onClick={() => done.current()}
        aria-label={toPlainText(STORY_LABEL.next)}
      />
    </div>
  )
}
