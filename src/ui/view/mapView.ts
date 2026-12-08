// 冒険の地図の判断（M10 の D1・D4・D5・D6）。純粋関数。
// 入り口は art.json の地図（kind: 'map'）の spots の順（道の順）。地図がなければ（fixtures）エリアを order の順に並べる。
// 入り口の印は重ねられる：いまここ（必ず1か所）・旗（クリア済み）・じゅんびちゅう・錠と霧。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog, Backdrop } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { implementedSpells, playerLevel, unlockedAreaIds } from '../../game/progression.ts'
import type { GenreId } from '../../game/types.ts'
import type { Insets, Placement, Size } from './placeView.ts'
import { placeArt } from './placeView.ts'

type MapBackdrop = Extract<Backdrop, { kind: 'map' }>

/** 地図の絵（art.json の kind: 'map'。多くても1つ）。なければ null */
export function worldMap(
  catalog: ArtCatalog,
): { readonly name: string; readonly backdrop: MapBackdrop } | null {
  for (const [name, backdrop] of Object.entries(catalog.backdrops)) {
    if (backdrop.kind === 'map') return { name, backdrop }
  }
  return null
}

/** 地図の上の帯（プレイヤーの札・ずかん・せってい）の高さ（px。CSS 変数で画面と共有する）。
 * 下は帯がないが、点の下に名前と「つぎの目標」の札（あわせて約62px）が入るよう、余白に足す */
export const MAP_INSETS: Insets = { top: 72, bottom: 32 }
/** 入り口の点を、帯と端からこれだけ離す（名札・いまここ の札が入るように） */
export const MAP_MARGIN = 36

/** 地図の絵を画面に置く（入り口が全部見えるかぎり大きく。M10 の D1） */
export function placeMap(box: Size, backdrop: MapBackdrop): Placement {
  return placeArt(
    box,
    backdrop.aspect,
    backdrop.spots.map((s) => [s.x, s.y] as const),
    MAP_INSETS,
    MAP_MARGIN,
  )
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
  const byId = new Map(areas.map((a) => [a.id, a]))
  const order: { id: string; pos: readonly [number, number] | null }[] =
    map === null
      ? [...areas].sort((a, b) => a.order - b.order).map((a) => ({ id: a.id, pos: null }))
      : map.backdrop.spots.map((s) => ({ id: s.area, pos: [s.x, s.y] as const }))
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

/** エリアの図鑑の数（出会った・弱点が分かった・全部。ボスを含む） */
export function areaBestiary(
  area: Area,
  save: Save,
): { readonly met: number; readonly weaknessKnown: number; readonly total: number } {
  const ids = [...new Set([...area.monsterIds, area.bossId])]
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
  return { kind: 'record', bestCombo: save.records[area.id]?.bestCombo ?? 0 }
}

/** エリアの窓（入り口を押したとき）の中身 */
export type AreaSheet =
  | {
      readonly kind: 'play'
      readonly area: Area
      /** テーマのジャンル（「○○に よわい モンスターが おおい みたい」。M10 の D4 で B） */
      readonly theme: readonly GenreId[]
      readonly record: Save['records'][string] | null
      readonly zukan: ReturnType<typeof areaBestiary>
      /** つぎの目標（クリア済みのときだけ） */
      readonly goal: NextGoal | null
      /** 主なボタン：続きから／いく（はじめて）／もういちど いく（クリア済み） */
      readonly action: 'continue' | 'enter' | 'replay'
      /** ほかのエリアに進行中の run があって入れない */
      readonly blocked: boolean
    }
  | { readonly kind: 'soon'; readonly name: string }
  | { readonly kind: 'locked'; readonly name: string; readonly prevName: string | null }

export function areaSheet(spot: SpotView, save: Save, ctx: GameContext): AreaSheet {
  const area = spot.area
  if (area === undefined || !spot.playable) {
    return spot.marks.soon
      ? { kind: 'soon', name: spot.name }
      : { kind: 'locked', name: spot.name, prevName: spot.prevName }
  }
  const cleared = save.progress.clearedAreaIds.includes(area.id)
  const runHere = save.run?.areaId === area.id
  return {
    kind: 'play',
    area,
    theme: area.theme,
    record: save.records[area.id] ?? null,
    zukan: areaBestiary(area, save),
    goal: cleared ? nextGoal(save, area, ctx) : null,
    action: runHere ? 'continue' : cleared ? 'replay' : 'enter',
    blocked: save.run !== null && !runHere,
  }
}
