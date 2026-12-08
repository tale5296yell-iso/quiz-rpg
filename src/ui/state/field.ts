// フィールドの自動の［すすむ］（M7 の D5、M9 で改めた）。純粋関数。
// step がフィールドに入る行動で fieldEntered を出したら、reducer が同じ処理の中で続けて advance を当てる
// （フィールドの画面が1フレームも描かれないように。読み込んだ直後は reducer の game を通らないので進まない）。
// M9 で、止まる理由（hurt・learned・boss）があっても止めないことにした（ユーザーの指摘「いやし は戦闘中に
// いつでも使える。わざわざ画面で止める必要はない」、2026-12-09）。止まる理由は M10 の歩くフィールドで使う。

import type { Save } from '../../data/saveSchema.ts'

/** 行動の後の save がフィールドに入ったところなら true */
export function shouldAutoAdvance(save: Save): boolean {
  if (save.run === null || save.run.battle !== null) return false
  return save.events.some((e) => e.type === 'fieldEntered')
}
