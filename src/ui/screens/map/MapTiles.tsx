// 地図のタイル（下から上へ積んだ絵）。地図の画面と、もらった地図をつなげる演出（src/story/MapJoin.tsx）で使う。

import type { CSSProperties } from 'react'
import { mapTileFiles } from '../../../data/art.ts'
import { ART_URLS } from '../../../data/load.ts'
import { type MapLayout, tileLoadOrder } from '../../view/mapView.ts'

/** 先に読むタイルの数（いまここ に近い順。ほかは後から。M14 の D8） */
const EAGER_TILES = 2
/** 縮小版もない場合の下地の色（下から。草原・雪と工場・夕やみの森・雲の上） */
const TILE_GROUND = ['#8fbf6a', '#d8e4ea', '#6f6a96', '#7a7f99'] as const

// 地続きの道が重なり帯の中でずれる境目だけ、専用のつなぎを置く。
function tileEdge(upper: string, lower: string | undefined, fade: number): string {
  if (fade <= 0) return ''
  if (upper === 'world-map-3' && lower === 'world-map-2') return 'map-tile-library'
  if (upper === 'world-map-4' && lower === 'world-map-3') return 'map-tile-sky'
  return 'map-tile-fade'
}

/** タイル（下から順。上のタイルが上に重なり、下のふちを fade の高さでぼかす。M14 の D2・D8） */
export function MapTiles({
  layout,
  width,
  focusY,
}: {
  readonly layout: MapLayout
  readonly width: number
  readonly focusY: number
}) {
  const order = tileLoadOrder(layout, focusY)
  return (
    <>
      {layout.tiles.map((tile, i) => {
        const files = mapTileFiles(tile.name, tile.widths)
        const srcSet = files.flatMap((f) => {
          const url = ART_URLS[f.file]
          return url === undefined ? [] : [`${url} ${f.width}w`]
        })
        const smallest = files.at(-1)
        const src = smallest === undefined ? undefined : ART_URLS[smallest.file]
        const eager = order.indexOf(i) < EAGER_TILES
        const edge = tileEdge(tile.name, layout.tiles[i - 1]?.name, tile.fade)
        return (
          <div
            key={tile.name}
            className={`map-tile ${edge}`}
            style={
              {
                top: tile.top * width,
                height: tile.height * width,
                '--fade': `${tile.fade * width}px`,
                '--ground': TILE_GROUND[i] ?? TILE_GROUND[0],
              } as CSSProperties
            }
          >
            {/* 縮小版と原寸の絵に同じ境目のマスクをかける。読み込みに失敗しても下絵は残る。 */}
            <div className="map-tile-art" data-tile={tile.name}>
              {src === undefined ? null : (
                <img
                  src={src}
                  srcSet={srcSet.join(', ')}
                  sizes={`${Math.round(width)}px`}
                  alt=""
                  draggable={false}
                  decoding="async"
                  fetchPriority={eager ? 'high' : 'low'}
                />
              )}
            </div>
          </div>
        )
      })}
    </>
  )
}
