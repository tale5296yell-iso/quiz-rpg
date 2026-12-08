// 開発用パネルの操作（M3 の D12・D21）。step を通さずに保存データを直接書き換える純粋関数。
// ゲームのルールではないので src/game に置かない。reducer には { type: 'debug', apply } で渡す。
// 変えるものがなければ、受け取った save をそのまま返す。

import type { SaveV1 } from '../data/saveSchema.ts'

/** じぶんの HP を指定の値にする（危険時の案内や、負けの流れを確かめる） */
export function setPlayerHp(save: SaveV1, hp: number): SaveV1 {
  if (save.run === null || save.run.hp === hp) return save
  return { ...save, run: { ...save.run, hp } }
}

/** てきの HP を指定の値にする（次の正解で倒せるように） */
export function setEnemyHp(save: SaveV1, hp: number): SaveV1 {
  const battle = save.run?.battle
  if (save.run === null || battle === null || battle === undefined || battle.enemyHp === hp)
    return save
  return { ...save, run: { ...save.run, battle: { ...battle, enemyHp: hp } } }
}

/** 経験値を足す（レベルと呪文の表示を確かめる） */
export function addExp(save: SaveV1, amount: number): SaveV1 {
  if (amount === 0) return save
  return { ...save, progress: { ...save.progress, exp: save.progress.exp + amount } }
}

/** ボスの前（戦闘の間で、ザコを全部倒した状態）へ */
export function skipToBoss(save: SaveV1, stageCount: number): SaveV1 {
  if (save.run === null) return save
  return { ...save, run: { ...save.run, defeatedCount: stageCount, battle: null } }
}
