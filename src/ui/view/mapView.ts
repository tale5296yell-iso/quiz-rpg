// 冒険の地図の判断（M10 の D1・D4・D5・D6、M14 の D2・D5〜D8）。純粋関数。
// 入り口は art.json の地図（kind: 'map'）の spots の順（道の順）。地図がなければ（fixtures）エリアを order の順に並べる。
// 地図はタイルを下から積んだ縦長の1枚（M14）。入り口の位置は地図全体の割合（0〜1）に直して持つ。
// 入り口の印は重ねられる：いまここ（必ず1か所）・旗（クリア済み）・じゅんびちゅう・錠と霧。

import { mapTileFiles } from '../../data/art.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog, Backdrop } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { implementedSpells, playerLevel, unlockedAreaIds } from '../../game/progression.ts'
import { areaBestCombo, areaMonsterIds, lastStageIndex, stageRecordOf } from '../../game/stages.ts'
import { type ArtUrls, backdropUrl } from './artView.ts'
import type { Insets } from './placeView.ts'

type MapBackdrop = Extract<Backdrop, { kind: 'map' }>

/** 地図（art.json の kind: 'map'。多くても1つ）。なければ null */
export function worldMap(
  catalog: ArtCatalog,
): { readonly name: string; readonly backdrop: MapBackdrop } | null {
  for (const [name, backdrop] of Object.entries(catalog.backdrops)) {
    if (backdrop.kind === 'map') return { name, backdrop }
  }
  return null
}

/** 地図の上の帯（プレイヤーの札・ずかん・せってい）の高さ（px。CSS 変数で画面と共有する）。下は帯がない */
export const MAP_INSETS: Insets = { top: 72, bottom: 0 }

/** 地図のタイル1枚の置き場所（長さはすべて地図の幅を 1 とした単位） */
export type MapTileView = {
  readonly name: string
  readonly widths: readonly number[]
  /** 地図の上の端からの位置と高さ */
  readonly top: number
  readonly height: number
  /** 上のタイルの下のふちを、この高さでぼかして下のタイルに重ねる（いちばん下のタイルは 0） */
  readonly fade: number
}

/** タイルを積んだ地図の形（M14 の D2）。タイルは下から順（DOM もこの順に置くと、上のタイルが上に重なる） */
export type MapLayout = {
  readonly tiles: readonly MapTileView[]
  /** 地図の高さ（地図の幅を 1 とした単位） */
  readonly height: number
}

/** タイルを下から積む。上のタイルは下のふちの overlap（自分の高さに対する割合）だけ、下のタイルに重なる */
export function mapLayout(catalog: ArtCatalog, map: MapBackdrop): MapLayout | null {
  const parts: { name: string; widths: readonly number[]; height: number }[] = []
  for (const name of map.tiles) {
    const tile = catalog.backdrops[name]
    if (tile === undefined || tile.kind !== 'mapTile') return null
    parts.push({ name, widths: tile.widths, height: 1 / tile.aspect })
  }
  // 上の端から順に置く（いちばん上のタイルの上の端が 0）
  const fromTop: MapTileView[] = []
  let top = 0
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i]
    if (part === undefined) continue
    const fade = i === 0 ? 0 : part.height * map.overlap
    fromTop.push({ ...part, top, fade })
    top += part.height - fade
  }
  const last = fromTop[fromTop.length - 1]
  const height = last === undefined ? 0 : last.top + last.height
  return { tiles: [...fromTop].reverse(), height }
}

/** タイルの中の点を、地図全体の割合（x：幅に対して、y：高さに対して。0〜1）に直す */
export function mapPointPos(
  layout: MapLayout,
  point: { readonly tile: number; readonly x: number; readonly y: number },
): readonly [number, number] | null {
  const tile = layout.tiles[point.tile]
  if (tile === undefined || layout.height <= 0) return null
  return [point.x, (tile.top + point.y * tile.height) / layout.height]
}

export type SpotMarks = {
  /** いまここ（地図の上で必ず1か所） */
  readonly here: boolean
  /** クリア済みの旗 */
  readonly flag: boolean
  /** じゅんびちゅう（まだ作っていないエリアの最初の1つ。遊べるエリアをすべてクリアした後） */
  readonly soon: boolean
  /** まだ行けない（錠と霧） */
  readonly locked: boolean
}

export type SpotView = {
  readonly id: string
  /** ふりがな記法つきの名前 */
  readonly name: string
  /** 地図の上の位置（0〜1）。地図がなければ null */
  readonly pos: readonly [number, number] | null
  /** 実在のエリア（まだ作っていなければ undefined） */
  readonly area: Area | undefined
  /** 入れる（解放済みの実在のエリア） */
  readonly playable: boolean
  readonly marks: SpotMarks
  /** 1つ前の入り口の名前（錠の窓の「<前>の ぬしを たおすと…」）。前がない・まだ作っていないエリアなら null */
  readonly prevName: string | null
}

/** 入り口の一覧（道の順） */
export function mapSpots(
  areas: readonly Area[],
  catalog: ArtCatalog,
  save: Save,
  upcomingNames: Readonly<Record<string, string>>,
): SpotView[] {
  const map = worldMap(catalog)
  const layout = map === null ? null : mapLayout(catalog, map.backdrop)
  const byId = new Map(areas.map((a) => [a.id, a]))
  const order: { id: string; pos: readonly [number, number] | null }[] =
    map === null
      ? [...areas].sort((a, b) => a.order - b.order).map((a) => ({ id: a.id, pos: null }))
      : map.backdrop.spots.map((s) => ({
          id: s.area,
          pos: layout === null ? null : mapPointPos(layout, s),
        }))
  const unlocked = unlockedAreaIds(areas, save.progress.clearedAreaIds)
  const cleared = save.progress.clearedAreaIds
  const playable = (id: string) => byId.has(id) && unlocked.includes(id)
  const playableIds = order.map((o) => o.id).filter(playable)
  // いまここ：①進行中の run ②まだクリアしていない遊べるエリア ③遊べるエリアのうち最後のもの
  const here =
    save.run?.areaId ??
    playableIds.find((id) => !cleared.includes(id)) ??
    playableIds[playableIds.length - 1] ??
    null
  const allCleared = playableIds.length > 0 && playableIds.every((id) => cleared.includes(id))
  const soonId = allCleared ? (order.find((o) => !byId.has(o.id))?.id ?? null) : null
  const nameOf = (id: string) => byId.get(id)?.name ?? upcomingNames[id] ?? id
  return order.map((o, i) => {
    const prev = order[i - 1]
    const isPlayable = playable(o.id)
    const soon = o.id === soonId
    return {
      id: o.id,
      name: nameOf(o.id),
      pos: o.pos,
      area: byId.get(o.id),
      playable: isPlayable,
      marks: {
        here: o.id === here,
        flag: cleared.includes(o.id),
        soon,
        locked: !isPlayable && !soon,
      },
      prevName: prev === undefined || !byId.has(prev.id) ? null : nameOf(prev.id),
    }
  })
}

/**
 * 霧のとばりの境目（M14 の D6）：いまここ・旗・じゅんびちゅう のどれでもない最初の入り口（錠の入り口）の
 * 高さ（地図の高さに対する割合）。その少し下から上を霧で覆う。錠の入り口がない・位置がなければ null。
 * 「中身がないか」では決めない（じゅんびちゅう の札が霧に入る・中身ができたエリアが霧の外に出るため。計画レビューの必須2）
 */
export function fogEdge(spots: readonly SpotView[]): number | null {
  const first = spots.find((s) => !s.marks.here && !s.marks.flag && !s.marks.soon)
  return first?.pos?.[1] ?? null
}

/**
 * たどった道（M14 の D7）：旗の立った入り口 i から i+1 までの道。点は地図全体の割合。
 * 入り口の点 → 道の点 → 次の入り口の点 の順
 */
export function traveledRoads(
  spots: readonly SpotView[],
  map: MapBackdrop,
  layout: MapLayout,
): (readonly (readonly [number, number])[])[] {
  const roads: (readonly (readonly [number, number])[])[] = []
  for (const [i, spot] of spots.entries()) {
    const next = spots[i + 1]
    const road = map.road[i]
    if (!spot.marks.flag || next === undefined || road === undefined) continue
    if (spot.pos === null || next.pos === null) continue
    const middle = road.flatMap((p) => {
      const pos = mapPointPos(layout, p)
      return pos === null ? [] : [pos]
    })
    roads.push([spot.pos, ...middle, next.pos])
  }
  return roads
}

/** タイルを読む順（見せたい高さ focusY に近いタイルから。focusY は地図の高さに対する割合。M14 の D8） */
export function tileLoadOrder(layout: MapLayout, focusY: number): number[] {
  const at = focusY * layout.height
  const distance = (t: MapTileView) =>
    at < t.top ? t.top - at : at > t.top + t.height ? at - (t.top + t.height) : 0
  return layout.tiles
    .map((tile, i) => ({ i, d: distance(tile) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.i)
}

/** 名札を伸ばす向き（地図の真ん中の側へ。右の半分の入り口は左へ。計画レビューの必須1） */
export function labelSide(pos: readonly [number, number]): 'left' | 'right' {
  return pos[0] > 0.5 ? 'left' : 'right'
}

/** エリアの図鑑の数（出会った・弱点が分かった・全部。ボスを含む） */
export function areaBestiary(
  area: Area,
  save: Save,
): { readonly met: number; readonly weaknessKnown: number; readonly total: number } {
  const ids = areaMonsterIds(area)
  const entries = ids.flatMap((id) => save.bestiary[id] ?? [])
  return {
    met: entries.length,
    weaknessKnown: entries.filter((e) => e.status === 'weaknessKnown').length,
    total: ids.length,
  }
}

/** つぎの目標（D5）。最初に当てはまるもの */
export type NextGoal =
  | { readonly kind: 'zukan'; readonly left: number }
  | { readonly kind: 'weakness'; readonly left: number }
  | { readonly kind: 'spell'; readonly level: number }
  /** まだ記録のないステージ（0 始まり。M13 の D4） */
  | { readonly kind: 'stage'; readonly index: number }
  /** ボスのステージの記録（クリアまでの問題数）がまだない */
  | { readonly kind: 'boss' }
  | { readonly kind: 'record'; readonly bestCombo: number }

export function nextGoal(save: Save, area: Area, ctx: GameContext): NextGoal {
  const zukan = areaBestiary(area, save)
  if (zukan.met < zukan.total) return { kind: 'zukan', left: zukan.total - zukan.met }
  if (zukan.weaknessKnown < zukan.total)
    return { kind: 'weakness', left: zukan.total - zukan.weaknessKnown }
  const { level } = playerLevel(save.progress.exp, ctx.balance)
  const upcoming = implementedSpells(ctx.balance)
    .map((id) => ctx.balance.spells[id].learnLevel)
    .filter((lv) => lv > level)
  if (upcoming.length > 0) return { kind: 'spell', level: Math.min(...upcoming) }
  // 記録の更新はステージの記録で判定する（M13 の D4）
  const record = save.records[area.id]
  const last = lastStageIndex(area)
  for (let i = 0; i < last; i++) {
    if (stageRecordOf(record, area, i) === null) return { kind: 'stage', index: i }
  }
  if ((stageRecordOf(record, area, last)?.fewestQuestions ?? null) === null) return { kind: 'boss' }
  return { kind: 'record', bestCombo: areaBestCombo(record) }
}

/** 入り口の窓（まだ行けない・準備中の入り口を押したとき）の中身。遊べる入り口はステージ一覧へ（M13 の D4） */
export type AreaSheet =
  | { readonly kind: 'soon'; readonly name: string }
  | { readonly kind: 'locked'; readonly name: string; readonly prevName: string | null }

/** 入り口を押したときの窓（遊べる入り口なら null：窓を出さずにステージ一覧へ切り替える） */
export function areaSheet(spot: SpotView): AreaSheet | null {
  if (spot.area !== undefined && spot.playable) return null
  return spot.marks.soon
    ? { kind: 'soon', name: spot.name }
    : { kind: 'locked', name: spot.name, prevName: spot.prevName }
}

/** メニューの画面に敷く絵：地図（いちばん下のタイルの、いちばん小さい幅の絵。M14 の D2）。なければタイトル */
export function menuBackdropUrl(
  catalog: ArtCatalog,
  kind: 'map' | 'title',
  urls: ArtUrls,
): string | null {
  if (kind === 'map') {
    const url = mapMenuTileUrl(catalog, urls)
    if (url !== null) return url
  }
  const title = Object.entries(catalog.backdrops).find(([, b]) => b.kind === 'title')
  return title === undefined ? null : backdropUrl(title[0], urls)
}

function mapMenuTileUrl(catalog: ArtCatalog, urls: ArtUrls): string | null {
  const name = worldMap(catalog)?.backdrop.tiles[0]
  const tile = name === undefined ? undefined : catalog.backdrops[name]
  if (name === undefined || tile === undefined || tile.kind !== 'mapTile') return null
  const smallest = mapTileFiles(name, tile.widths).at(-1)
  return smallest === undefined ? null : (urls[smallest.file] ?? null)
}
