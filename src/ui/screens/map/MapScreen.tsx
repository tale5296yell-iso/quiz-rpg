// 冒険の地図（design.md 6.1・4.11・4.14、M10 の D1・D5・D6、M14）：タイルを積んだ縦長の地図の上に、道の順の入り口。
// 指・マウス・ホイールで動かす（MapViewport）。行けない所は霧のとばり、クリアした区間に たどった道。
// 上の帯：プレイヤーの札（押すとステータス）・［図鑑］・［設定］。入り口を押すとステージ一覧（錠・準備中は一言の窓）。
// 地図の絵がないとき（fixtures）は、入り口を順に並べたボタンで出す。判断は mapView・panView（純粋関数）。

import { type CSSProperties, useState } from 'react'
import { mapTileFiles } from '../../../data/art.ts'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import { playerStatus } from '../../../game/save.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, MAP, MAP_UPCOMING, STORAGE } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Emblem, Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { StorageNotice } from '../../components/StorageNotice.tsx'
import { Window } from '../../components/Window.tsx'
import {
  areaSheet,
  fogEdge,
  labelSide,
  MAP_INSETS,
  type MapLayout,
  mapLayout,
  mapSpots,
  nextGoal,
  type SpotView,
  tileLoadOrder,
  traveledRoads,
  worldMap,
} from '../../view/mapView.ts'
import type { PlayProps } from '../shared.ts'
import { AreaSheetWindow, goalText } from './AreaSheet.tsx'
import { MapViewport } from './MapViewport.tsx'

const UPCOMING_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MAP_UPCOMING).map(([id, entry]) => [id, say(entry)]),
)

/** 霧のとばりの下のふちを、錠の入り口の点からこれだけ下に置く（px。名札と錠も霧の中に入れる） */
const FOG_BELOW = 64
/** 先に読むタイルの数（いまここ に近い順。ほかは後から。M14 の D8） */
const EAGER_TILES = 2
/** タイルを読み終わるまでの下地の色（下から。草原・雪と工場・夕やみの森・雲の上） */
const TILE_GROUND = ['#8fbf6a', '#d8e4ea', '#6f6a96', '#7a7f99'] as const

/** 上の帯の高さを画面と共有する（mapView.MAP_INSETS） */
const MAP_VARS = { '--map-top': `${MAP_INSETS.top}px` } as CSSProperties

export type MapScreenProps = PlayProps & {
  /** ボスに勝ってクリアした直後（route が afterClear。D6） */
  readonly justCleared?: boolean
}

export function MapScreen(props: MapScreenProps) {
  const { state, save, ctx, dispatch, guard, justCleared = false } = props
  const mode = save.profile.display
  const [selected, setSelected] = useState<string | null>(null)
  const [afterClear, setAfterClear] = useState<string | null>(null)
  const map = worldMap(ctx.content.art)
  const layout = map === null ? null : mapLayout(ctx.content.art, map.backdrop)
  const spots = mapSpots(ctx.content.areas, ctx.content.art, save, UPCOMING_NAMES)
  const hereSpot = spots.find((s) => s.marks.here) ?? null
  const fogY = fogEdge(spots)
  const roads = map === null || layout === null ? [] : traveledRoads(spots, map.backdrop, layout)
  const status = playerStatus(save, ctx.balance)
  const hp = save.run?.hp ?? status.maxHp
  const mp = save.run?.mp ?? status.maxMp
  const open = spots.find((s) => s.id === selected) ?? null
  const openSheet = open === null ? null : areaSheet(open)
  const lastCleared = save.progress.clearedAreaIds.at(-1)
  const clearedArea = lastCleared === undefined ? undefined : ctx.index.areaById.get(lastCleared)
  // クリアした窓を閉じたら、旗の立ったエリアの次の入り口へ寄せる（新しく行ける所を見せる。M14 の D5）
  const nextAfterClear = spots[spots.findIndex((s) => s.id === afterClear) + 1] ?? null
  const glideTo =
    afterClear === null || nextAfterClear?.pos == null
      ? null
      : { y: nextAfterClear.pos[1], key: afterClear }

  const spotButton = (spot: SpotView, i: number) => {
    // クリア済みで「いまここ」のときは、札の下につぎの目標（D1・D5。窓を開かなくても見える）
    const goal =
      spot.marks.here && spot.marks.flag && spot.area !== undefined
        ? goalText(nextGoal(save, spot.area, ctx))
        : null
    const classes = [
      'spot',
      spot.marks.here ? 'spot-here' : '',
      spot.marks.flag ? 'spot-flag' : '',
      spot.marks.soon ? 'spot-soon' : '',
      spot.marks.locked ? 'spot-locked' : '',
      spot.pos === null ? '' : `spot-side-${labelSide(spot.pos)}`,
      justCleared && spot.id === lastCleared ? 'spot-raise' : '',
    ].join(' ')
    return (
      <button
        key={spot.id}
        type="button"
        data-spot={spot.id}
        data-y={spot.pos?.[1]}
        className={classes}
        style={
          spot.pos === null
            ? { animationDelay: `${i * 60}ms` }
            : { left: `${spot.pos[0] * 100}%`, top: `${spot.pos[1] * 100}%` }
        }
        onClick={guard(() =>
          // 遊べる入り口は窓を出さずにステージ一覧へ（M13 の D4）。錠・準備中は一言の窓
          areaSheet(spot) === null
            ? dispatch({ type: 'navigate', route: 'stages', areaId: spot.id, now: Date.now() })
            : setSelected(spot.id),
        )}
      >
        <span className="spot-pin" aria-hidden="true">
          {spot.marks.flag ? <Flag /> : null}
          {spot.marks.locked ? <Lock /> : null}
        </span>
        {spot.marks.here || spot.marks.soon ? (
          <span className={`spot-chip ${spot.marks.soon ? 'spot-chip-soon' : ''}`}>
            <Ruby text={say(spot.marks.here ? MAP.here : MAP.soon)} mode={mode} />
          </span>
        ) : null}
        <span className="spot-name ruby-lines">
          <Ruby text={spot.name} mode={mode} />
          {spot.marks.locked ? (
            <span className="sr-only">{toPlainText(say(MAP.locked))}</span>
          ) : null}
        </span>
        {goal !== null ? (
          <span className="spot-goal">
            <Ruby text={goal} mode={mode} />
          </span>
        ) : null}
      </button>
    )
  }

  return (
    <main className="q-screen q-root map-screen" style={MAP_VARS}>
      {map !== null && layout !== null ? (
        <MapViewport
          heightRatio={layout.height}
          focusY={hereSpot?.pos?.[1] ?? null}
          memoryKey={save.id}
          glideTo={glideTo}
          label={toPlainText(say(MAP.heading))}
          hereAria={toPlainText(say(MAP.backToHere))}
          hereLabel={
            <>
              <HerePin />
              <Ruby text={say(MAP.backToHere)} mode={mode} />
            </>
          }
          hint={
            <>
              <Finger />
              <Ruby text={say(MAP.dragHint)} mode={mode} />
            </>
          }
        >
          {(width) => (
            <>
              <MapTiles layout={layout} width={width} focusY={hereSpot?.pos?.[1] ?? 1} />
              {fogY === null ? null : (
                <div
                  className="map-fog"
                  aria-hidden="true"
                  style={{ height: fogY * layout.height * width + FOG_BELOW }}
                />
              )}
              <MapRoads roads={roads} heightRatio={layout.height} />
              {spots.map(spotButton)}
            </>
          )}
        </MapViewport>
      ) : (
        // 地図の絵がないとき（fixtures）：入り口を道の順（下から上）に並べる
        <div className="map-list">{[...spots].reverse().map(spotButton)}</div>
      )}

      {/* 上の帯 */}
      <header className="map-head">
        <button
          type="button"
          className="hbtn"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
        >
          <Icon name="home" />
          <Ruby text={say(MAP.home)} mode={mode} />
        </button>
        <button
          type="button"
          className="pchip"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'status', now: Date.now() }))}
          aria-label={toPlainText(say(MAP.status))}
        >
          <span className="pchip-crest" aria-hidden="true">
            <Emblem />
          </span>
          <span className="pchip-body">
            <b>
              {save.profile.name} <span className="lv">Lv{status.level}</span>
            </b>
            <span className="pchip-bars">
              <Bar value={hp} max={status.maxHp} tone="hp" />
              <Bar value={mp} max={status.maxMp} tone="mp" />
            </span>
          </span>
        </button>
        <button
          type="button"
          className="hbtn"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'zukan', now: Date.now() }))}
        >
          <Icon name="book" />
          <Ruby text={say(MAP.zukan)} mode={mode} />
        </button>
        <button
          type="button"
          className="hbtn"
          onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
          aria-label={toPlainText(say(COMMON.settings))}
        >
          <Icon name="gear" />
        </button>
      </header>

      <div className="map-notice">
        <StorageNotice state={state} mode={mode} />
        {state.notice === 'runDropped' ? (
          // 読み込みの修復で run を捨てたとき、1回だけ（M4 の D5）
          <Window className="map-note" role="status">
            <p className="ruby-lines">
              <Ruby text={say(STORAGE.runDropped)} mode={mode} />
            </p>
          </Window>
        ) : null}
      </div>

      {open !== null && openSheet !== null ? (
        <AreaSheetWindow
          mode={mode}
          spot={open}
          sheet={openSheet}
          onClose={guard(() => setSelected(null))}
        />
      ) : justCleared && clearedArea !== undefined ? (
        // クリアした直後（D6）：地図の上に1回だけ。［閉じる］で地図（route を map に）
        <div className="sheetm-wrap">
          <Window className="sheetm" crest>
            <h2 className="sheetm-title ruby-lines">
              <Ruby text={say(MAP.clearedTitle, { area: clearedArea.name })} mode={mode} />
            </h2>
            <p className="sheetm-hint ruby-lines">
              <Ruby text={say(MAP.clearedBody)} mode={mode} />
            </p>
            <p className="sheetm-goal ruby-lines">
              <Ruby text={goalText(nextGoal(save, clearedArea, ctx))} mode={mode} />
            </p>
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() => {
                setAfterClear(clearedArea.id)
                dispatch({ type: 'navigate', route: 'map', now: Date.now() })
              })}
            >
              <Ruby text={say(COMMON.close)} mode={mode} />
            </CmdButton>
          </Window>
        </div>
      ) : null}
    </main>
  )
}

/** タイル（下から順。上のタイルが上に重なり、下のふちを fade の高さでぼかす。M14 の D2・D8） */
function MapTiles({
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
        return (
          <div
            key={tile.name}
            className={`map-tile ${tile.fade > 0 ? 'map-tile-fade' : ''}`}
            style={
              {
                top: tile.top * width,
                height: tile.height * width,
                '--fade': `${tile.fade * width}px`,
                '--ground': TILE_GROUND[i] ?? TILE_GROUND[0],
              } as CSSProperties
            }
          >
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
        )
      })}
    </>
  )
}

/** たどった道（クリアした区間の金の点線。M14 の D7）。点は地図全体の割合 */
function MapRoads({
  roads,
  heightRatio,
}: {
  readonly roads: readonly (readonly (readonly [number, number])[])[]
  readonly heightRatio: number
}) {
  if (roads.length === 0) return null
  const h = heightRatio * 1000
  const points = (road: readonly (readonly [number, number])[]) =>
    road.map(([x, y]) => `${(x * 1000).toFixed(1)},${(y * h).toFixed(1)}`).join(' ')
  return (
    <svg
      className="map-roads"
      viewBox={`0 0 1000 ${h.toFixed(1)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {roads.map((road) => (
        <g key={points(road)}>
          <polyline className="map-road-shade" points={points(road)} />
          <polyline className="map-road" points={points(road)} />
        </g>
      ))}
    </svg>
  )
}

/** ［いまここへ］の印 */
function HerePin() {
  return (
    <svg className="map-here-pin" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 22s7-7.2 7-12.5A7 7 0 0 0 5 9.5C5 14.8 12 22 12 22Z"
        fill="url(#gGold)"
        stroke="#5a3a0e"
        strokeWidth="1.4"
      />
      <circle cx="12" cy="9.5" r="2.6" fill="#fff6d8" stroke="#5a3a0e" strokeWidth="1" />
    </svg>
  )
}

/** 「ゆびで うごかせるよ」の指（上下にゆれる。map.css） */
function Finger() {
  return (
    <svg className="map-hint-finger" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l5.2 1.1a2 2 0 0 1 1.6 2.2l-.6 4.6A3 3 0 0 1 15.2 20.5H11a3 3 0 0 1-2.4-1.2L5.4 15a1.6 1.6 0 0 1 2.4-2.1Z"
        fill="#fff6e6"
        stroke="#3a2408"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** クリアの旗（試作の旗。はためきは transform の傾き。map.css） */
function Flag() {
  return (
    <svg className="spot-flag-svg" viewBox="0 0 44 56" aria-hidden="true">
      <ellipse cx="10" cy="52" rx="10" ry="2.6" fill="#000" opacity=".3" />
      <path d="M2 51 L4 45 H16 L18 51Z" fill="#c8bfae" stroke="#4a4236" strokeWidth="1" />
      <rect
        x="8.6"
        y="6"
        width="2.8"
        height="40"
        rx="1.2"
        fill="#8a5a2a"
        stroke="#3a2008"
        strokeWidth=".6"
      />
      <circle cx="10" cy="5" r="3.4" fill="url(#gGold)" stroke="#5a3a0e" strokeWidth=".8" />
      <g className="spot-cloth">
        <path
          d="M11 8 C17 4 23 11 31 7 C33 7 36 6 38 7 C36 12 37 18 38 22 C31 22 25 26 17 23 C14 22 12 22 11 23Z"
          fill="#e0283a"
          stroke="#5a0610"
          strokeWidth="1"
        />
        <path
          d="M23 10.5 l1.5 3.3 3.6.3 -2.7 2.4 .8 3.5 -3.2-1.9 -3.2 1.9 .8-3.5 -2.7-2.4 3.6-.3Z"
          fill="url(#gGold)"
          stroke="#6a3a08"
          strokeWidth=".7"
        />
      </g>
    </svg>
  )
}

function Lock() {
  return (
    <svg className="spot-lock" viewBox="0 0 12 12" aria-hidden="true">
      <rect
        x="2"
        y="5"
        width="8"
        height="6"
        rx="1"
        fill="#d8dde2"
        stroke="#4a5058"
        strokeWidth=".6"
      />
      <path d="M4 5V3.5a2 2 0 0 1 4 0V5" stroke="#d8dde2" strokeWidth="1.4" fill="none" />
    </svg>
  )
}
