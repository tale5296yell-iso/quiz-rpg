// 文字送り（M9 の D3）。純粋関数。
// ふりがな記法の文を「出す単位」に分ける：ふりがなの塊（{漢字|かんじ}）は1単位（途中の漢字だけを出さない）、ほかは1字ずつ。
// 時間の値は画面の定数で、ゲームのバランスではないので BALANCE に入れない。

import { isRubySeg, parseFurigana } from '../../data/furigana.ts'

/** 1字（1単位）を出す間隔 */
export const TYPE_CHAR_MS = 26
/** 空白の間隔（分かち書きの区切りは短く） */
export const TYPE_SPACE_MS = 10

/** 出す単位。at は、文の始めから見え始めるまでの時間（ミリ秒） */
export type TypeUnit = {
  readonly text: string
  readonly ruby: string | null
  readonly ms: number
  readonly at: number
}

/** 幅のない印（行を切る・切らない）。見えないので時間を使わない */
const NO_WIDTH = /^[\u200b\u2060]$/

function unitMs(ch: string): number {
  if (NO_WIDTH.test(ch)) return 0
  return ch === ' ' || ch === '　' ? TYPE_SPACE_MS : TYPE_CHAR_MS
}

/** 出す単位の並び。記法が壊れていれば全体を1単位にする。漢字の塊は、字の数だけ時間をかける（出る速さをそろえる） */
export function typeUnits(text: string): readonly TypeUnit[] {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return [{ text, ruby: null, ms: 0, at: 0 }]
  const units: TypeUnit[] = []
  let at = 0
  const push = (unit: string, ruby: string | null, ms: number) => {
    units.push({ text: unit, ruby, ms, at })
    at += ms
  }
  for (const seg of parsed.segs) {
    if (isRubySeg(seg)) push(seg.base, seg.ruby, TYPE_CHAR_MS * [...seg.base].length)
    else for (const ch of seg.t) push(ch, null, unitMs(ch))
  }
  return units
}

/** 全文を出し終えるまでの時間（動きを減らす設定では 0） */
export function typeDurationMs(text: string, reduced: boolean): number {
  if (reduced) return 0
  return typeUnits(text).reduce((sum, u) => sum + u.ms, 0)
}
