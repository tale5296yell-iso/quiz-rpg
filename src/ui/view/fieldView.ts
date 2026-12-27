// 道中（一人称のフィールド）の判断（M10 の D2・D3）。純粋関数。
// 歩く演出は、次の戦闘の演出の頭に足す cue（timeline の walkIn・walk・walkBoss → encounter・lair）。
// どの道の絵を出すか・絵をどこに置くかを決める。

import type { Area, ArtCatalog, Backdrop } from '../../data/schema.ts'
import { isLastStage, stageAt } from '../../game/stages.ts'
import type { ArtPoint, Insets, Placement, Size } from './placeView.ts'
import { placeArt } from './placeView.ts'

type FieldBackdrop = Extract<Backdrop, { kind: 'field' }>

export type FieldScene = {
  /** 道の絵（art.json の backdrops のキー）。絵がなければ null（道の色のグラデーションだけ） */
  readonly name: string | null
  readonly backdrop: FieldBackdrop | null
  /** 同じ絵が続いた数（0 から）。1つごとに消失点へ少し寄って、奥へ進んだように見せる */
  readonly step: number
  /** 道の目印と出会いの位置（奥へ寄った後の座標、絵の幅・高さに対する割合） */
  readonly landmarks: {
    readonly mark: number
    readonly opposite?: number
    readonly top?: number
    readonly encounter: number
  } | null
  /** ボスの手前 */
  readonly boss: boolean
}

/** 同じ絵が続くとき、1つごとに寄る量と、寄る回数の上限（出会いの位置が帯の下に隠れないように） */
export const FIELD_DEPTH_STEP = 0.04
export const FIELD_DEPTH_MAX_STEPS = 3

/** 同じ絵が続いた数から、寄る倍率 */
export function fieldDepthScale(step: number): number {
  return 1 + Math.min(Math.max(0, step), FIELD_DEPTH_MAX_STEPS) * FIELD_DEPTH_STEP
}

/** ステージの中で、i 体目の前の道の絵の番号（fields の添字。M15 の D7） */
export function fieldIndexAt(count: number, zakoCount: number, i: number): number {
  if (count <= 1 || zakoCount <= 0) return 0
  return Math.min(count - 1, Math.floor((Math.min(i, zakoCount - 1) * count) / zakoCount))
}

/**
 * 次の戦闘の前に歩く道の絵（M13 の D1、M15 の D7）。nextIndex は次に戦うザコの番号（そのステージで倒した数）。
 * 絵はステージの fields を倒した数で進め（i 体目は fields[floor(i × 枚数 ÷ ザコの数)]）、同じ絵が続けば奥へ寄る。
 * 道中は背景本来の色を保つ。
 * 最後のステージでザコを全部倒したらボスの手前（最後の絵に夜の色）。絵がなければ null
 */
export function fieldSceneFor(
  area: Area | undefined,
  stageIndex: number | null,
  nextIndex: number,
  catalog: ArtCatalog,
): FieldScene {
  // 修行（stageIndex が null。M21 の D5）は、最後のステージの道の絵。ぬしの手前にはならない
  const stage =
    area === undefined
      ? undefined
      : stageIndex === null
        ? area.stages.at(-1)
        : stageAt(area, stageIndex)
  const zakoCount = stage?.zakoCount ?? 0
  const boss =
    area !== undefined &&
    stage !== undefined &&
    isLastStage(area, stageIndex) &&
    nextIndex >= zakoCount
  const fields = stage?.fields ?? []
  // やぐらの広場だけは、初戦の後にヨーヨンと遊ぶ間に日が暮れる。
  // 初戦の勝利画面までは昼、挿絵から道へ戻ったら、同じ広場の夕景。
  const plaza = fields[0] === 'festival-field-7' && fields[1] === 'festival-field-2'
  const indexAt = (i: number) => (plaza ? Number(i > 0) : fieldIndexAt(fields.length, zakoCount, i))
  const index = boss ? fields.length - 1 : indexAt(nextIndex)
  const name = fields[index]
  // 同じ絵が続いた数：この絵が始まった番号から数える（ボスの手前は、最後の絵の続き）
  const first = Array.from({ length: zakoCount }, (_, i) => i).find((i) => indexAt(i) === index)
  const step = first === undefined ? 0 : Math.max(0, nextIndex - first)
  const found = name === undefined ? undefined : catalog.backdrops[name]
  const backdrop = found?.kind === 'field' ? found : null
  // 会話と直後の歩きで同じ構図を保つ。岩の左右の印、橋の左の岩柱、金の帯、本棚の右の本。
  let landmarks: FieldScene['landmarks'] = null
  const marks = name ? trailMarks[name] : undefined
  if (backdrop && marks && nextIndex === 1) {
    const origin = backdrop.vanish[0]
    const zoomX = (x: number) => origin + (x - origin) * fieldDepthScale(step)
    const y = backdrop.vanish[1]
    landmarks = {
      mark: zoomX(marks.x),
      opposite: marks.opposite === undefined ? undefined : zoomX(marks.opposite),
      top: marks.top === undefined ? undefined : y + (marks.top - y) * fieldDepthScale(step),
      encounter: zoomX(backdrop.encounter[0]),
    }
  }
  return { name: backdrop === null ? null : (name ?? null), backdrop, step, landmarks, boss }
}

/**
 * ザコ戦の背景にする道の絵（M25、いその決定 2026-12-17）。直前に歩いた道の絵のまま戦い、敵が道から飛び出してきたように見せる。
 * stageIndex は修行なら null（FieldStage と同じ）。戦っているザコの番号で選ぶ（勝つと倒した数が先に増えるので、勝った後は1つ戻す。絵が勝った瞬間に変わらないように）。
 * 道の絵がなければ null（呼ぶ側が戦闘の絵にする）
 */
export function battleFieldScene(
  area: Area | undefined,
  stageIndex: number | null,
  defeatedCount: number,
  won: boolean,
  catalog: ArtCatalog,
): { readonly name: string; readonly focusY: number } | null {
  const stage =
    area === undefined
      ? undefined
      : stageIndex === null
        ? area.stages.at(-1)
        : stageAt(area, stageIndex)
  const zakoCount = stage?.zakoCount ?? 0
  const index = Math.max(0, Math.min(zakoCount - 1, defeatedCount - (won ? 1 : 0)))
  const scene = fieldSceneFor(area, stageIndex, index, catalog)
  if (scene.name === null || scene.backdrop === null) return null
  // 地図の間は額の下端を残し、手前のじゅうたんに足が着くようにする。
  if (scene.name === 'castle-field-7') return { name: scene.name, focusY: 0.3 }
  return {
    name: scene.name,
    // 月夜の飛び石は手前の岸まで見せる。足幅の広い子も水面に立たないようにする。
    focusY: scene.name === 'darkforest-field-4' ? 0.93 : scene.backdrop.encounter[1],
  }
}

// 黒岩では両側の印を、海底では「飛ばす」ボタンの下に鏡面を見せる。
const trailMarks: Readonly<Record<string, { x: number; opposite?: number; top?: number }>> = {
  'volcano-field-2': { x: 0.13, opposite: 0.84 },
  'volcano-field-7': { x: 0.1 },
  'volcano-field-3': { x: 0.145 },
  'seatemple-field-6': { x: 0.87, top: 0.255 },
  'library-field-8': { x: 0.98 },
}

/** 道の画面の上の帯（エリアの名札・進み具合）と、下のメッセージの窓の高さ（px。CSS 変数で画面と共有する） */
export const FIELD_INSETS: Insets = { top: 64, bottom: 150 }
/** 大事な点（消失点・出会い・看板）を、帯と端からこれだけ離す */
export const FIELD_MARGIN = 20

/** 必ず見せる点：消失点・出会いの位置・看板の真ん中 */
export function fieldNeedPoints(backdrop: FieldBackdrop): ArtPoint[] {
  const sign: ArtPoint[] =
    backdrop.sign === undefined ? [] : [[backdrop.sign.x + backdrop.sign.w / 2, backdrop.sign.y]]
  return [backdrop.vanish, backdrop.encounter, ...sign]
}

/** 道の絵を画面に置く */
export function placeField(
  box: Size,
  backdrop: FieldBackdrop,
  landmarks: FieldScene['landmarks'] = null,
): Placement {
  const points = fieldNeedPoints(backdrop)
  if (landmarks?.top !== undefined) points.push([backdrop.vanish[0], landmarks.top])
  const p = placeArt(box, backdrop.aspect, points, FIELD_INSETS, FIELD_MARGIN, backdrop.vanish[0])
  if (landmarks === null) return p
  const markX = p.left + landmarks.mark * p.width
  if (landmarks.opposite !== undefined) {
    if (markX >= FIELD_MARGIN && p.left + landmarks.opposite * p.width <= box.width - FIELD_MARGIN)
      return p
    points.push([landmarks.mark, backdrop.vanish[1]], [landmarks.opposite, backdrop.vanish[1]])
    return placeArt(box, backdrop.aspect, points, FIELD_INSETS, FIELD_MARGIN, backdrop.vanish[0])
  }
  if (landmarks.mark > landmarks.encounter) {
    if (markX <= box.width) return p
    // 本や金の帯の右側に絵幅の1%を残す。細い画面でも遭遇時の影絵が左に切れないようにする。
    const left = Math.max(
      box.width - (landmarks.mark + 0.01) * p.width,
      56 - landmarks.encounter * p.width,
    )
    return { ...p, left }
  }
  if (markX >= FIELD_MARGIN) return p
  // 印が隠れる分だけ右へずらす。出会いの位置まで隠れるほど細い画面では両方が入るように縮める。
  const left = Math.min(0, FIELD_MARGIN - landmarks.mark * p.width)
  // 遭遇時の「！」は中心より右に最大55px。道と奥行きの拡大を含め、右側に88px残す。
  const right = 88
  if (left + landmarks.encounter * p.width <= box.width - right) return { ...p, left }
  points.push([landmarks.mark, backdrop.vanish[1]], [landmarks.encounter, backdrop.encounter[1]])
  const available = { ...box, width: Math.max(1, box.width - right + FIELD_MARGIN) }
  return placeArt(
    available,
    backdrop.aspect,
    points,
    FIELD_INSETS,
    FIELD_MARGIN,
    backdrop.vanish[0],
  )
}

/** 歩く文の候補の数（進み具合で順に選ぶ。乱数は使わない） */
/**
 * 何番目の歩く文を出すか（count 個の中から）。ステージごとに始まりをずらし、同じステージの中では順に進む
 * （M16 の実機の指摘：どのステージでも同じ言葉が並ばないように）
 */
export function walkLineIndex(
  nextIndex: number,
  stageIndex: number,
  count: number,
  field?: string,
): number {
  if (count <= 0) return 0
  // 会話を増やさず、今の絵に合う既存の短文を使う。石畳に足跡はなく、木陰からは柱が見える。
  const matching = field ? scenicLines[field]?.[nextIndex - 1] : undefined
  const i = matching ?? stageIndex * 2 + nextIndex - 1
  return ((i % count) + count) % count
}

// walkLinesOf の順番。先頭の3つは全エリア共通。
const scenicLines: Readonly<Record<string, readonly number[]>> = {
  // 同じ道で「進む」が続かないよう、足音や目印の描写を間に挟む。
  'forest-field-1': [0, 4],
  'forest-field-sun': [5, 3],
  'forest-field-3': [1, 4],
  'cave-field-1': [1, 4],
  'cave-field-2': [6, 4],
  'cave-field-3': [1, 6, 3],
  'ruins-field-3': [1, 5, 3],
  'fruit-field-1': [1, 3],
  'snow-field-1': [1, 3],
  'snow-field-2': [6, 0, 4],
  'snow-field-7': [1, 6],
  'snow-field-4': [0, 4, 6],
  'festival-field-1': [0, 4],
  'festival-field-3': [1, 6],
  'festival-field-4': [0, 6, 3],
  'factory-field-1': [0, 3, 5],
  'factory-field-3': [1, 6, 3],
  'factory-field-4': [0, 4, 5],
  'observatory-field-1': [0, 4, 3],
  'observatory-field-2': [6, 0, 5],
  'observatory-field-3': [1, 4],
  'observatory-field-4': [0, 3, 6],
  'library-field-1': [3, 5, 2],
  'library-field-6': [6, 0, 4],
  'library-field-9': [0, 4, 6],
  'volcano-field-1': [0, 4, 3],
  'volcano-field-2': [6, 0, 3],
  'volcano-field-7': [1, 4, 3],
  'volcano-field-4': [0, 5, 3],
  'seatemple-field-6': [6, 0, 5, 4],
  'seatemple-field-7': [1, 4, 3],
  'seatemple-field-9': [0, 4, 5, 3],
  'toyland-field-1': [0, 6, 5, 3],
  'toyland-field-2': [6, 0, 5, 4],
  'toyland-field-7': [1, 4, 3],
  'toyland-field-9': [0, 4, 6, 3],
  'skytemple-field-1': [0, 4, 5, 3],
  'skytemple-field-4': [6, 0, 4, 5],
  'skytemple-field-5': [1, 5, 3],
  'ice-field-1': [0, 6, 4, 3],
  'ice-field-4': [6, 0, 4, 5],
  'ice-field-5': [1, 4, 3],
  'ice-field-8': [0, 5, 6],
  'darkforest-field-1': [0, 5, 4, 3],
  'darkforest-field-4': [6, 0, 5, 2],
  'darkforest-field-5': [1, 5, 3],
  'darkforest-field-8': [0, 4, 2],
  'castle-field-1': [0, 4, 6, 3],
  'castle-field-4': [6, 0, 5, 3],
  'forest-field-steps': [3, 6],
  'cave-field-6': [3, 5],
  'ruins-field-1': [4, 3],
  'ruins-field-5': [5, 4],
  'ruins-field-6': [3, 0],
  'ruins-field-4': [3, 5, 2],
  'fruit-field-5': [4],
  'fruit-field-6': [6, 5],
  'fruit-field-2': [4, 0],
  'fruit-field-3': [1, 3, 5],
  // 広場への道では、まだちょうちんに火が入っていない。
  'festival-field-6': [4, 0, 5],
  'festival-field-7': [6, 1, 3],
  'festival-field-8': [6, 2],
  'factory-field-6': [5, 0],
  'factory-field-7': [2, 6],
  'factory-field-8': [4, 1],
  // 工房のそばでは大きな汽笛を鳴らさないと約束している。
  'toyland-field-4': [2, 3, 5],
}
