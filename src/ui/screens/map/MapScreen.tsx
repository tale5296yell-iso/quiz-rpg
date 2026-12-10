// 冒険の地図（design.md 6.1・4.11・4.14、M10 の D1・D5・D6、M14）：タイルを積んだ縦長の地図の上に、道の順の入り口。
// 指・マウス・ホイールで動かす（MapViewport）。入り口は看板（印・名前・王冠）。行けない所の目印は雲で覆う。
// エリアへ向かう道にステージの道しるべの石と、たどった道。出会ったモンスターと小さな動き（M14 の D13〜D15）。
// 上の帯：プレイヤーの札（押すとステータス）・［図鑑］・［設定］。入り口を押すとステージ一覧（錠・準備中は一言の窓）。
// 地図の絵がないとき（fixtures）は、入り口を順に並べたボタンで出す。判断は mapView・panView（純粋関数）。

import { type CSSProperties, useState } from 'react'
import { backdropFile, mapTileFiles } from '../../../data/art.ts'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import { pendingSpellNotice, playerStatus } from '../../../game/save.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, MAP, MAP_UPCOMING, STORAGE } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Emblem, Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { SpellCard } from '../../components/SpellCard.tsx'
import { StorageNotice } from '../../components/StorageNotice.tsx'
import { Window } from '../../components/Window.tsx'
import {
  areaCrowns,
  areaSheet,
  CRITTERS_PER_SPOT,
  holdReveal,
  MAP_INSETS,
  type MapLayout,
  mapLayout,
  mapPointPos,
  mapSpots,
  openedByClear,
  pendingAreaOpen,
  revealAfterClear,
  type SpotView,
  spotCritters,
  tileLoadOrder,
  worldMap,
} from '../../view/mapView.ts'
import type { PlayProps } from '../shared.ts'
import { AreaSheetWindow, themeOf } from './AreaSheet.tsx'
import { MapAmbientLayer, MapCloud, MapCritters, MapDefs } from './MapDecor.tsx'
import { MapEmblem } from './MapEmblem.tsx'
import { MapViewport } from './MapViewport.tsx'

const UPCOMING_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MAP_UPCOMING).map(([id, entry]) => [id, say(entry)]),
)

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
  // エリアの紋章の絵（エリアの ID → URL。なければ SVG の紋章）
  const emblemUrls = new Map(
    (map?.backdrop.spots ?? []).flatMap((s) => {
      const url = s.emblem === undefined ? undefined : ART_URLS[backdropFile(s.emblem)]
      return url === undefined ? [] : [[s.area, url] as const]
    }),
  )
  // 錠の絵（届いていなければ SVG の錠）
  const lockUrl =
    map?.backdrop.lock === undefined ? null : (ART_URLS[backdropFile(map.backdrop.lock)] ?? null)
  // 雲の絵（届いていなければ SVG の雲）
  const cloudUrls = (map?.backdrop.clouds ?? []).flatMap((name) => {
    const url = ART_URLS[backdropFile(name)]
    return url === undefined ? [] : [url]
  })
  // いまクリアしたエリア（ボスに勝ったエリア）。clearedAreaIds の最後は「最後にはじめてクリアしたエリア」なので、
  // やり直しのクリアでは別のエリアを指す（M16 の実装レビューの必須）
  const lastCleared = justCleared ? state.stageAreaId : null
  const allSpots = mapSpots(ctx.content.areas, ctx.content.art, save, UPCOMING_NAMES)
  // はじめてクリアした直後：クリアの窓を閉じるまで、晴れる予定の入り口は雲の下のまま（M14 の D13）
  const spots = holdReveal(
    allSpots,
    justCleared && afterClear === null ? revealAfterClear(allSpots, lastCleared, save) : null,
  )
  const hereSpot = spots.find((s) => s.marks.here) ?? null
  // たどった道・跳ねるモンスター（M14 の D7・D15）
  const critters = spots.flatMap((spot, i) => {
    const points = map?.backdrop.spots[i]?.critters ?? []
    if (layout === null) return []
    return spotCritters(spot, save, Math.min(points.length, CRITTERS_PER_SPOT)).flatMap((id, k) => {
      const monster = ctx.index.monsterById.get(id)
      const point = points[k]
      const pos = point === undefined ? null : mapPointPos(layout, point)
      return monster === undefined || pos === null ? [] : [{ pos, monster }]
    })
  })
  const ambient =
    map === null || layout === null
      ? []
      : (map.backdrop.ambient ?? []).flatMap((a) => {
          const pos = mapPointPos(layout, a)
          return pos === null ? [] : [{ pos, kind: a.kind }]
        })
  const status = playerStatus(save, ctx.balance)
  const hp = save.run?.hp ?? status.maxHp
  const mp = save.run?.mp ?? status.maxMp
  // 地図の知らせ（進行中の run がなく、クリアの窓・読み込みの修復の知らせが出ていないとき）。
  // 「行けるように なった！」（M16 の D4）を先に、その後に「おぼえた！」（M15 の D4）
  const quiet = save.run === null && !justCleared && state.notice !== 'runDropped'
  const areaOpen = quiet ? pendingAreaOpen(spots, save) : null
  const spellNotice = quiet && areaOpen === null ? pendingSpellNotice(save, ctx.balance) : null
  const open = spots.find((s) => s.id === selected) ?? null
  const openSheet = open === null ? null : areaSheet(open)
  const clearedArea = lastCleared === null ? undefined : ctx.index.areaById.get(lastCleared)
  // クリアした窓を閉じたら、旗の立ったエリアの次の入り口へ寄せる（新しく行ける所を見せる。M14 の D5）
  const nextAfterClear = spots[spots.findIndex((s) => s.id === afterClear) + 1] ?? null
  // はじめてクリアした後：次の入り口の雲が晴れる（M14 の D13）
  const revealId = revealAfterClear(spots, afterClear, save)
  // 寄せる先：クリアの窓を閉じた後は次の入り口、「行けるように なった！」のときはその入り口
  const glideTo =
    afterClear !== null && nextAfterClear?.pos != null
      ? { y: nextAfterClear.pos[1], key: afterClear }
      : areaOpen?.pos != null
        ? { y: areaOpen.pos[1], key: `open:${areaOpen.id}` }
        : null
  // はじめてのクリアで、次の入り口が遊べるか（クリアの窓の文を変える。M16）
  const openedNow = justCleared ? openedByClear(allSpots, lastCleared, save) : null
  // クリアの窓の文：はじめてのクリアで次が遊べる → 行けるように なった、次がまだない → 準備中、
  // やり直しのクリアで次がもう遊べる → 文なし（M16 の実装レビューの必須）
  const nextPlayable =
    clearedArea !== undefined &&
    (allSpots[allSpots.findIndex((s) => s.id === clearedArea.id) + 1]?.playable ?? false)
  const clearedBody =
    openedNow !== null ? MAP.clearedBodyOpen : nextPlayable ? null : MAP.clearedBody

  const spotButton = (spot: SpotView, i: number) => {
    const theme = themeOf(spot.id)
    const crowns = spot.area === undefined || !spot.playable ? null : areaCrowns(save, spot.area)
    const revealed = spot.id === revealId
    const classes = [
      'spot',
      theme === null ? '' : `at-${theme}`,
      spot.marks.here ? 'spot-here' : '',
      spot.marks.flag ? 'spot-flag' : '',
      spot.marks.soon ? 'spot-soon' : '',
      spot.marks.locked ? 'spot-locked' : '',
      justCleared && spot.id === lastCleared ? 'spot-raise' : '',
      revealed ? 'spot-revealed' : '',
    ].join(' ')
    const sub = spot.marks.locked
      ? say(MAP.locked)
      : spot.marks.soon
        ? say(MAP.soon)
        : crowns === null
          ? null
          : say(MAP.crowns, { got: crowns.got, total: crowns.total })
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
        {spot.marks.here || revealed ? (
          <span className={`spot-chip ${revealed ? 'spot-chip-new' : ''}`}>
            <Ruby text={say(revealed ? MAP.revealed : MAP.here)} mode={mode} />
          </span>
        ) : null}
        {/* 目印の絵の上は、押せる余白（M14 の D16） */}
        <span className="spot-medal" aria-hidden="true">
          <MapEmblem
            theme={theme}
            locked={spot.marks.locked}
            src={emblemUrls.get(spot.id) ?? null}
            lockSrc={lockUrl}
          />
        </span>
        {/* 名前のリボン（切れ込みの clip-path の外にメダルを出すため、包みに入れる） */}
        <span className="spot-ribbon-wrap">
          <span className="spot-ribbon">
            <span className="spot-name ruby-lines">
              <Ruby text={spot.marks.hidden ? say(MAP.unknown) : spot.name} mode={mode} />
            </span>
          </span>
          {spot.marks.flag ? <ClearMedal /> : null}
        </span>
        {sub === null ? null : (
          <span className="board-sub ruby-lines">
            {crowns === null ? null : <Crown />}
            <Ruby text={sub} mode={mode} />
          </span>
        )}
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
              <MapDefs />
              <MapTiles layout={layout} width={width} focusY={hereSpot?.pos?.[1] ?? 1} />
              <MapAmbientLayer items={ambient} />
              <MapCritters critters={critters} catalog={ctx.content.art} />
              {spots.map((spot, i) =>
                spot.pos !== null && (spot.marks.locked || spot.id === revealId) ? (
                  <MapCloud
                    key={spot.id}
                    pos={spot.pos}
                    index={i}
                    parting={spot.id === revealId}
                    src={cloudUrls.length === 0 ? null : (cloudUrls[i % cloudUrls.length] ?? null)}
                  />
                ) : null,
              )}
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
            {clearedBody !== null && (
              <p className="sheetm-hint ruby-lines">
                <Ruby text={say(clearedBody)} mode={mode} />
              </p>
            )}
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() => {
                setAfterClear(clearedArea.id)
                // 雲が晴れる遊べる入り口には、同じ操作の中で「行けるように なった！」の印を付ける
                // （後から付けると、雲の演出に知らせが重なる。M16 の計画レビューの必須）
                if (openedNow !== null)
                  dispatch({ type: 'areaOpenSeen', areaId: openedNow, now: Date.now() })
                dispatch({ type: 'navigate', route: 'map', now: Date.now() })
              })}
            >
              <Ruby text={say(COMMON.close)} mode={mode} />
            </CmdButton>
          </Window>
        </div>
      ) : areaOpen !== null ? (
        // 前からクリアしていたプレイヤーへ：新しいエリアに行けるようになった（M16 の D4）
        <div className="sheetm-wrap">
          <Window className="sheetm" crest role="dialog">
            <h2 className="sheetm-title ruby-lines">
              <Ruby text={say(MAP.areaOpenTitle, { area: areaOpen.name })} mode={mode} />
            </h2>
            <p className="sheetm-hint ruby-lines">
              <Ruby text={say(MAP.areaOpenBody)} mode={mode} />
            </p>
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() =>
                dispatch({ type: 'areaOpenSeen', areaId: areaOpen.id, now: Date.now() }),
              )}
            >
              <Ruby text={say(COMMON.close)} mode={mode} />
            </CmdButton>
          </Window>
        </div>
      ) : spellNotice !== null ? (
        <div className="sheetm-wrap">
          <Window className="sheetm" crest role="dialog">
            <h2 className="sheetm-title ruby-lines">
              <Ruby
                text={say(
                  spellNotice.spells.length > 0 ? MAP.spellNoticeTitle : MAP.levelNoticeTitle,
                )}
                mode={mode}
              />
            </h2>
            {spellNotice.spells.length > 0 ? (
              <div className="scard-list">
                {spellNotice.spells.map((spell) => (
                  <SpellCard
                    key={spell}
                    spell={spell}
                    mpCost={ctx.balance.spells[spell].mpCost}
                    mode={mode}
                    size="big"
                  />
                ))}
              </div>
            ) : null}
            {spellNotice.level !== null ? (
              <p className="sheetm-hint ruby-lines">
                <Ruby text={say(MAP.levelNotice, { level: spellNotice.level })} mode={mode} />
              </p>
            ) : null}
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() => dispatch({ type: 'spellNoticeSeen', now: Date.now() }))}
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

/** クリアの金のメダル（名前のリボンの右上に小さく。旗をやめた：M16 の実機の指摘。map.css） */
function ClearMedal() {
  return (
    <svg className="spot-clear" viewBox="0 0 40 46" aria-hidden="true">
      {/* リボンの2本の帯（エリアの色。端に切れ込み） */}
      <path className="spot-clear-ribbon" d="M9 22 L4 44 L9.5 40 L13.5 45 L18 25Z" />
      <path className="spot-clear-ribbon" d="M31 22 L36 44 L30.5 40 L26.5 45 L22 25Z" />
      {/* メダルの影（地図の CSS では filter を使わない決まりなので、絵の中に描く） */}
      <circle cx="20.5" cy="20" r="16.5" fill="#000" opacity=".4" />
      {/* メダル：外の金の輪、内の一段暗い金、浮き彫りの星、つや */}
      <circle cx="20" cy="18" r="16" fill="url(#gGold)" stroke="#5a3a0e" strokeWidth="1.6" />
      <circle cx="20" cy="18" r="11.5" fill="#d29a32" stroke="#fff3c0" strokeWidth="1.2" />
      <path
        d="M20 9.5 l2.6 5.4 5.9 .7 -4.4 4 1.2 5.8 -5.3 -3 -5.3 3 1.2 -5.8 -4.4 -4 5.9 -.7Z"
        fill="#fff3c0"
        stroke="#7a4a0e"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M9 12 A12 12 0 0 1 17 5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        opacity=".75"
        strokeLinecap="round"
      />
      {/* ときどき光る、きらめき */}
      <path
        className="spot-clear-glint"
        d="M33 3 l1.2 3.3 3.3 1.2 -3.3 1.2 -1.2 3.3 -1.2 -3.3 -3.3 -1.2 3.3 -1.2Z"
        fill="#fff"
      />
    </svg>
  )
}

/** 看板の王冠（王冠の数の前） */
function Crown() {
  return (
    <svg className="board-crown" viewBox="0 0 16 12" aria-hidden="true">
      <path
        d="M1.5 3.5 5 6.5 8 1.5 11 6.5 14.5 3.5 13 10.5H3Z"
        fill="url(#gGold)"
        stroke="#5a3a0e"
        strokeWidth=".9"
        strokeLinejoin="round"
      />
    </svg>
  )
}
