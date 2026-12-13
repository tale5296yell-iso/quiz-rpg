// 絵の替わり方（M22。いその指摘 2026-12-14「ぱっと切り替わるのがぶつ切り感」。演出デザイナー役の設計）。純粋関数。
// 文の窓を閉じる → 前の絵を下に残したまま、次の絵を上から溶かして出す → 絵が8割ほど見えたら窓を出す。
// 長さは2つだけ：ふつうに溶ける melt と、時間や場所が飛ぶ所・暗い画面や白い光を通る所の slow。

import type { SceneStep } from './sceneSteps.ts'

export type Turn = 'melt' | 'slow'

/** ms：次の絵が溶けて出る長さ。wait：その始まりから、文の窓が出るまで */
export const TURN_MS: Readonly<Record<Turn, { readonly ms: number; readonly wait: number }>> = {
  melt: { ms: 800, wait: 480 },
  slow: { ms: 1400, wait: 800 },
}
/** 動きを減らす設定：短い溶けだけ残し、待たせない */
export const TURN_REDUCED = { ms: 200, wait: 0 } as const
/** 前の窓を閉じる長さ（story.css の st-closing） */
export const CLOSE_MS = 180
/** 手紙の机を片づける長さ（story.css の lt-closing） */
export const LETTER_CLOSE_MS = 300
/** 窓が出始めてから、文字送りが始まるまで */
export const TYPE_LAG_MS = 120

/** 後ろの1枚の名前（絵・暗い画面・道やぬしの部屋） */
const layerName = (step: SceneStep | undefined): string =>
  step === undefined ? '' : step.kind === 'card' ? 'card' : (step.art ?? 'place')

/** 後ろの1枚が、いつから続いているか（その1枚の初めの窓の番号。同じ番号なら、絵は替わっていない） */
export function layerStart(steps: readonly SceneStep[], index: number): number {
  let start = index
  while (start > 0 && layerName(steps[start - 1]) === layerName(steps[index])) start--
  return start
}

/** 窓から窓への、絵の替わり方（替わらなければ null） */
export function turnOf(steps: readonly SceneStep[], from: number, to: number): Turn | null {
  if (layerStart(steps, from) === layerStart(steps, to)) return null
  const before = steps[from]
  const after = steps[to]
  const throughColor =
    before?.kind === 'card' ||
    after?.kind === 'card' ||
    (before?.kind === 'still' && before.veil !== null)
  return throughColor || after?.slow === true ? 'slow' : 'melt'
}
