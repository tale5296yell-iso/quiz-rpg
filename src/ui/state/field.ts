// フィールドで止まらないときの自動の［すすむ］（M7 の D5）。純粋関数。
// step がフィールドに入る行動で fieldEntered を出し、止まる理由が空なら、reducer が同じ処理の中で
// 続けて advance を当てる（「戦闘の間」の画面が1フレームも描かれないように。読み込んだ直後は reducer の
// game を通らないので進まない）。M10 で、フィールドの歩く演出の後に送る形に変える。

import type { Save } from '../../data/saveSchema.ts'

/** 行動の後の save がフィールドで、止まる理由がなければ true */
export function shouldAutoAdvance(save: Save): boolean {
  if (save.run === null || save.run.battle !== null) return false
  return save.events.some((e) => e.type === 'fieldEntered' && e.reasons.length === 0)
}
