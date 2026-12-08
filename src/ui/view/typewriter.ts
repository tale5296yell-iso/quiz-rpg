// 文字送り（M9 の D3）。純粋関数。
// ふりがな記法の文を「出す単位」に分ける：ふりがなの塊（{漢字|かんじ}）は1単位（途中の漢字だけを出さない）、ほかは1字ずつ。
// 時間の値は画面の定数で、ゲームのバランスではないので BALANCE に入れない。

import { isRubySeg, parseFurigana } from '../../data/furigana.ts'

/** 1字（1単位）を出す間隔 */
export const TYPE_CHAR_MS = 26
/** 空白の間隔（分かち書きの区切りは短く） */
export const TYPE_SPACE_MS = 10

type Unit = { readonly source: string; readonly ms: number }

/** 出す単位（記法の元の文字列と、出すのにかかる時間）。記法が壊れていれば全体を1単位にする */
export function typeUnits(text: string): readonly Unit[] {
  const parsed = parseFurigana(text)
  if (!parsed.ok) return [{ source: text, ms: 0 }]
  const units: Unit[] = []
  for (const seg of parsed.segs) {
    if (isRubySeg(seg)) {
      units.push({ source: `{${seg.base}|${seg.ruby}}`, ms: TYPE_CHAR_MS })
      continue
    }
    for (const ch of seg.t) {
      units.push({ source: ch, ms: ch === ' ' || ch === '　' ? TYPE_SPACE_MS : TYPE_CHAR_MS })
    }
  }
  return units
}

/** 全文を出し終えるまでの時間（動きを減らす設定では 0） */
export function typeDurationMs(text: string, reduced: boolean): number {
  if (reduced) return 0
  return typeUnits(text).reduce((sum, u) => sum + u.ms, 0)
}

/**
 * 出している単位の数。全文を出した（revealed）・動きを減らす設定・時間が来た、なら全部
 */
export function visibleUnits(
  text: string,
  elapsedMs: number,
  revealed: boolean,
  reduced: boolean,
): number {
  const units = typeUnits(text)
  if (revealed || reduced) return units.length
  let time = 0
  let count = 0
  for (const unit of units) {
    time += unit.ms
    if (time > elapsedMs) break
    count += 1
  }
  return count
}

/** 先頭から n 単位までの、ふりがな記法の文字列 */
export function partialText(text: string, count: number): string {
  return typeUnits(text)
    .slice(0, Math.max(0, count))
    .map((u) => u.source)
    .join('')
}

/** 全文を出し終えたか */
export function isFullyTyped(text: string, elapsedMs: number, revealed: boolean, reduced: boolean) {
  return visibleUnits(text, elapsedMs, revealed, reduced) >= typeUnits(text).length
}
