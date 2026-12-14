// 冒険の地図（design.md 6.1・4.11・4.14、M10 の D1・D5・D6、M14）：タイルを積んだ縦長の地図の上に、道の順の入り口。
// 指・マウス・ホイールで動かす（MapViewport）。入り口は看板（印・名前・王冠）。行けない所の目印は雲で覆う。
// エリアへ向かう道にステージの道しるべの石と、たどった道。出会ったモンスターと小さな動き（M14 の D13〜D15）。
// 上の帯：プレイヤーの札（押すとステータス）・［図鑑］・［設定］。入り口を押すとステージ一覧（錠・準備中は一言の窓）。
// 地図の絵がないとき（fixtures）は、入り口を順に並べたボタンで出す。判断は mapView・panView（純粋関数）。

import { type CSSProperties, useEffect, useState } from 'react'
import { backdropFile, mapTileFiles } from '../../../data/art.ts'
import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import { say } from '../../../text/entry.ts'
import {
  COMMON,
  COMPANIONS,
  MAP,
  MAP_UPCOMING,
  SETTINGS,
  STORAGE,
  TRAINING,
  WHISTLE,
} from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Emblem, Icon } from '../../components/Icon.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { Ruby } from '../../components/Ruby.tsx'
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
  mapWallet,
  openedByClear,
  pendingAreaOpen,
  revealAfterClear,
  type SpotView,
  spotCritters,
  tileLoadOrder,
  worldMap,
} from '../../view/mapView.ts'
import { ARRIVAL_MS, letterTip, receivedLetters } from '../../view/storyView.ts'
import { hasTrainingMark, pendingTrainingOpen, trainingForms } from '../../view/trainingView.ts'
import type { PlayProps } from '../shared.ts'
import { AreaSheetWindow, themeOf } from './AreaSheet.tsx'
import { MapAmbientLayer, MapCloud, MapCritters, MapDefs } from './MapDecor.tsx'
import { MapEmblem } from './MapEmblem.tsx'
import { MapViewport } from './MapViewport.tsx'
import { PlaceName } from './PlaceName.tsx'

const UPCOMING_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MAP_UPCOMING).map(([id, entry]) => [id, say(entry)]),
)

/** 先に読むタイルの数（いまここ に近い順。ほかは後から。M14 の D8） */
const EAGER_TILES = 2
/** 2回目からのクリアで、旗が立つ動き（map.css の spot-raise。0.4秒待って0.6秒）を見せる時間（ミリ秒） */
const FLAG_RAISE_MS = 1200
/** はじめてのクリアで雲が晴れ終わる（map.css の map-cloud-l。0.5秒待って1.2秒）のを見せてから、修行の案内を出す（ミリ秒） */
const CLOUD_PART_MS = 2400
/** 雲が晴れてから、その土地の名前を帯で見せる（始まりと長さ。地図の知らせは、消えるまで待つ） */
const PLACE_NAME_MS = { delay: 1500, show: 3400 } as const
/** タイルを読み終わるまでの下地の色（下から。草原・雪と工場・夕やみの森・雲の上） */
const TILE_GROUND = ['#8fbf6a', '#d8e4ea', '#6f6a96', '#7a7f99'] as const

/** 下の帯の高さを画面と共有する（mapView.MAP_INSETS） */
const MAP_VARS = { '--map-bottom': `${MAP_INSETS.bottom}px` } as CSSProperties

export type MapScreenProps = PlayProps & {
  /** ボスに勝ってクリアした直後（route が afterClear。D6） */
  readonly justCleared?: boolean
}

export function MapScreen(props: MapScreenProps) {
  const {
    state,
    save,
    ctx,
    dispatch,
    guard,
    story,
    storyOpen,
    arriving,
    justCleared = false,
  } = props
  const mode = save.profile.display
  const [selected, setSelected] = useState<string | null>(null)
  const [afterClear, setAfterClear] = useState<string | null>(null)
  // お父さんの手紙（M22 の D5）：受け取った手紙があれば、下のタブから見返せる
  const [lettersOpen, setLettersOpen] = useState(false)
  const letters = story === null ? [] : receivedLetters(save, ctx, story.hasLetter)
  const unread = letters.some((l) => l.unread)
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
  // 地図の知らせ（進行中の run がなく、クリアの窓・読み込みの修復の知らせが出ていないとき）。
  // 「行けるように なった！」（M16 の D4）
  const quiet =
    save.run === null && !justCleared && state.notice !== 'runDropped' && !storyOpen && !lettersOpen
  const areaOpen = quiet ? pendingAreaOpen(spots, save) : null
  // 修行の案内（M21 の D4。1回だけ）。雲が晴れるのを見終わり、ほかの知らせがないとき
  const [cloudsGone, setCloudsGone] = useState(false)
  useEffect(() => {
    if (afterClear === null) return
    const timer = window.setTimeout(
      () => setCloudsGone(true),
      Math.max(CLOUD_PART_MS, PLACE_NAME_MS.delay + PLACE_NAME_MS.show),
    )
    return () => window.clearTimeout(timer)
  }, [afterClear])
  const trainingOpen =
    quiet && areaOpen === null && !state.settingsOpen && (afterClear === null || cloudsGone)
      ? pendingTrainingOpen(save, ctx)
      : null
  const open = spots.find((s) => s.id === selected) ?? null
  const openSheet = open === null ? null : areaSheet(open)
  const clearedArea = lastCleared === null ? undefined : ctx.index.areaById.get(lastCleared)
  // クリアした窓を閉じたら、旗の立ったエリアの次の入り口へ寄せる（新しく行ける所を見せる。M14 の D5）
  const nextAfterClear = spots[spots.findIndex((s) => s.id === afterClear) + 1] ?? null
  // はじめてクリアした後：次の入り口の雲が晴れる（M14 の D13）
  const revealId = revealAfterClear(spots, afterClear, save)
  const revealedSpot = spots.find((s) => s.id === revealId && s.playable) ?? null
  // 寄せる先：クリアの窓を閉じた後は次の入り口、「行けるように なった！」のときはその入り口
  const glideTo =
    afterClear !== null && nextAfterClear?.pos != null
      ? { y: nextAfterClear.pos[1], key: afterClear }
      : areaOpen?.pos != null
        ? { y: areaOpen.pos[1], key: `open:${areaOpen.id}` }
        : null
  // はじめてのクリアで、次の入り口が遊べるか（クリアの窓の文を変える。M16）
  const openedNow = justCleared ? openedByClear(allSpots, lastCleared, save) : null
  // クリアの窓は、はじめてのクリアだけ（次が遊べる → 行けるように なった、まだない → 準備中）。
  // 2回目からは窓を出さず、旗が立つのを見せてから、ふつうの地図に戻す（M20）
  const firstClear = revealAfterClear(allSpots, lastCleared, save) !== null
  const clearedAgain = clearedArea !== undefined && !firstClear
  // メニューを開いている間は待つ（地図へ戻すと、開いた窓まで閉じてしまうため）
  const waitForMenu = state.settingsOpen
  useEffect(() => {
    if (!clearedAgain || waitForMenu) return
    const timer = window.setTimeout(
      () => dispatch({ type: 'navigate', route: 'map', now: Date.now() }),
      FLAG_RAISE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [clearedAgain, waitForMenu, dispatch])

  const mapLine = clearedArea === undefined ? null : (story?.mapLine(clearedArea.id) ?? null)

  const wallet = mapWallet(save)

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
          {hasTrainingMark(save, spot.id, ctx) ? (
            <span
              className="spot-training"
              role="img"
              aria-label={toPlainText(say(TRAINING.mapMark))}
            >
              <Icon name="feather" />
            </span>
          ) : null}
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
          arrival={arriving ? ARRIVAL_MS : null}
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

      {/* 右上：持っている数（見るだけ。押すのは下の入り口に通す。M21、いその決定 C 案） */}
      {wallet === null ? null : (
        <div
          className="map-wallet"
          role="img"
          aria-label={[
            say(WHISTLE.shards, { n: wallet.shards }),
            say(TRAINING.feathers, { n: wallet.feathers }),
          ]
            .map((x) => toPlainText(x))
            .join(' ')}
        >
          <Icon name="shard" />
          <b>{wallet.shards}</b>
          <i />
          <Icon name="feather" />
          <b>{wallet.feathers}</b>
        </div>
      )}

      {/* 下の帯（親指の届く所）：自分・仲間・図鑑・メニュー。タイトルはメニューの窓の中（いその指摘・UI レビュー 2026-12-12） */}
      <nav className="map-tabs">
        <button
          type="button"
          className="mtab mtab-me"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'status', now: Date.now() }))}
          aria-label={`${save.profile.name} ${toPlainText(say(MAP.status))}`}
        >
          <span className="mtab-icon" aria-hidden="true">
            <Emblem />
          </span>
          <b className="mtab-label mtab-name">{save.profile.name}</b>
        </button>
        {save.progress.companions.length > 0 ? (
          <button
            type="button"
            className="mtab mtab-party"
            onClick={guard(() =>
              dispatch({ type: 'navigate', route: 'companions', now: Date.now() }),
            )}
            aria-label={toPlainText(say(MAP.companions, { n: save.progress.companions.length }))}
          >
            <span className="mtab-icon" aria-hidden="true">
              <Icon name="star" />
              <span className="mtab-badge">{save.progress.companions.length}</span>
            </span>
            <span className="mtab-label ruby-lines">
              <Ruby text={say(COMPANIONS.mapButton)} mode={mode} />
            </span>
          </button>
        ) : null}
        {story !== null && letters.length > 0 ? (
          <button
            type="button"
            className="mtab mtab-letters"
            onClick={guard(() => setLettersOpen(true))}
            aria-label={[story.labels.letters, ...(unread ? [story.labels.unread] : [])]
              .map((x) => toPlainText(x))
              .join(' ')}
          >
            <span className="mtab-icon" aria-hidden="true">
              <LetterMark />
              {unread ? <span className="st-tab-new">!</span> : null}
            </span>
            <span className="mtab-label ruby-lines">
              <Ruby text={story.labels.letters} mode={mode} />
            </span>
          </button>
        ) : null}
        <button
          type="button"
          className="mtab"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'zukan', now: Date.now() }))}
        >
          <span className="mtab-icon" aria-hidden="true">
            <Icon name="book" />
          </span>
          <span className="mtab-label ruby-lines">
            <Ruby text={say(MAP.zukan)} mode={mode} />
          </span>
        </button>
        <button
          type="button"
          className="mtab"
          onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
        >
          <span className="mtab-icon" aria-hidden="true">
            <Icon name="gear" />
          </span>
          <span className="mtab-label ruby-lines">
            <Ruby text={say(SETTINGS.heading)} mode={mode} />
          </span>
        </button>
      </nav>

      {/* 新しい土地の雲が晴れたら、名前を大きく出す（プロローグで はじまりの森に着いたときと同じ帯） */}
      {revealedSpot === null ? null : (
        <PlaceName
          key={revealedSpot.id}
          name={revealedSpot.name}
          mode={mode}
          delayMs={PLACE_NAME_MS.delay}
          showMs={PLACE_NAME_MS.show}
        />
      )}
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
      ) : storyOpen ? null : firstClear && clearedArea !== undefined ? (
        // クリアした直後（D6）：地図の上に1回だけ。［閉じる］で地図（route を map に）
        <div className="sheetm-wrap">
          <Window className="sheetm" crest>
            <h2 className="sheetm-title ruby-lines">
              <Ruby
                text={
                  openedNow === null
                    ? say(MAP.clearedSoonTitle)
                    : say(MAP.clearedOpenTitle, {
                        area: allSpots.find((s) => s.id === openedNow)?.name ?? '',
                      })
                }
                mode={mode}
              />
            </h2>
            {/* 地図をはめる → 行けるようになる、の順。次のエリアが準備中なら出さない（「待っててね」と食い違う） */}
            {mapLine === null || openedNow === null ? null : (
              <p className="sheetm-hint ruby-lines">
                <Ruby text={mapLine} mode={mode} />
              </p>
            )}
            <p className="sheetm-hint ruby-lines">
              <Ruby
                text={say(openedNow === null ? MAP.clearedSoonBody : MAP.clearedOpenBody)}
                mode={mode}
              />
            </p>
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
      ) : trainingOpen !== null ? (
        <div className="sheetm-wrap">
          <Window className="sheetm tr-open" crest role="dialog">
            <div className="tr-open-art">
              {trainingForms(save, trainingOpen, ctx)
                .slice(0, 1)
                .map(({ monster }) => (
                  <MonsterArt
                    key={monster.id}
                    art={monster.art}
                    catalog={ctx.content.art}
                    label={toPlainText(monster.name)}
                    still
                  />
                ))}
            </div>
            <p className="sheetm-hint ruby-lines">
              <Ruby text={say(TRAINING.openTip)} mode={mode} />
            </p>
            <p className="sheetm-hint ruby-lines">
              <Ruby text={say(TRAINING.openPlace, { area: trainingOpen.name })} mode={mode} />
            </p>
            <CmdButton
              variant="primary"
              wide
              onClick={guard(() => dispatch({ type: 'trainingOpenSeen', now: Date.now() }))}
            >
              <Ruby text={say(TRAINING.openOk)} mode={mode} />
            </CmdButton>
          </Window>
        </div>
      ) : null}
      {story !== null && lettersOpen ? (
        <story.LetterBook
          letters={letters}
          more={ctx.content.areas.some(
            (a) => story.hasLetter(a.id) && !letters.some((l) => l.areaId === a.id),
          )}
          ctx={ctx}
          mode={mode}
          guard={guard}
          onRead={(areaId) =>
            dispatch({ type: 'storySeen', tips: [letterTip(areaId)], now: Date.now() })
          }
          onClose={guard(() => setLettersOpen(false))}
        />
      ) : null}
    </main>
  )
}

/** 下のタブ［手紙］の印（封筒） */
function LetterMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="2"
        y="5"
        width="20"
        height="14.5"
        rx="1.8"
        fill="#f7e9c4"
        stroke="#5a3a0e"
        strokeWidth="1.5"
      />
      <path d="M2.8 6.2 12 13.6l9.2-7.4" fill="none" stroke="#5a3a0e" strokeWidth="1.5" />
      <circle cx="12" cy="13.6" r="2.7" fill="#b33a3a" stroke="#5a1212" strokeWidth="1" />
    </svg>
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
