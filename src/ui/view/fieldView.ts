// 道中（一人称のフィールド）の判断（M10 の D2・D3）。純粋関数。
// 歩く演出は、次の戦闘の演出の頭に足す cue（timeline の walkIn・walk・walkBoss → encounter・lair）。
// どの道の絵を出すか・絵をどこに置くかを決める。

import type { Area, ArtCatalog, Backdrop } from '../../data/schema.ts'
import type { ArtPoint, Insets, Placement, Size } from './placeView.ts'
import { placeArt } from './placeView.ts'

type FieldBackdrop = Extract<Backdrop, { kind: 'field' }>

export type FieldScene = {
  /** 道の絵（art.json の backdrops のキー）。絵がなければ null（道の色のグラデーションだけ） */
  readonly name: string | null
  readonly backdrop: FieldBackdrop | null
  /** 夕暮れの色を重ねる（同じ絵の2回目。動かない層の色。filter は使わない） */
  readonly dusk: boolean
  /** ボスの手前 */
  readonly boss: boolean
}

/**
 * 次の戦闘の前に歩く道の絵。nextIndex は次に戦うザコの番号（倒した数）。stageCount 以上ならボスの手前。
 * 絵が n 枚：ザコの i 体目は field[min(i, n−2)]、i が n−2 を超えたら夕暮れ、ボスは最後の絵。
 * n=1 なら全部その1枚、n=0 なら絵なし
 */
export function fieldSceneFor(
  area: Area | undefined,
  nextIndex: number,
  catalog: ArtCatalog,
): FieldScene {
  const boss = area !== undefined && nextIndex >= area.stageCount
  const fields = area?.art?.field ?? []
  const n = fields.length
  const pick = (): { name: string | undefined; dusk: boolean } => {
    if (n === 0) return { name: undefined, dusk: false }
    if (n === 1) return { name: fields[0], dusk: false }
    if (boss) return { name: fields[n - 1], dusk: false }
    const last = n - 2
    return { name: fields[Math.min(nextIndex, last)], dusk: nextIndex > last }
  }
  const { name, dusk } = pick()
  const found = name === undefined ? undefined : catalog.backdrops[name]
  const backdrop = found?.kind === 'field' ? found : null
  return { name: backdrop === null ? null : (name ?? null), backdrop, dusk, boss }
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
export function placeField(box: Size, backdrop: FieldBackdrop): Placement {
  return placeArt(box, backdrop.aspect, fieldNeedPoints(backdrop), FIELD_INSETS, FIELD_MARGIN)
}

/** 歩く文の候補の数（進み具合で順に選ぶ。乱数は使わない） */
export const WALK_LINE_COUNT = 3

/** 何番目の歩く文を出すか */
export function walkLineIndex(nextIndex: number): number {
  return ((nextIndex % WALK_LINE_COUNT) + WALK_LINE_COUNT) % WALK_LINE_COUNT
}
