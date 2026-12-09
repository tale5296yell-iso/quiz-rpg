// 開発用パネルの操作（M3 の D12・D21）。step を通さずに保存データを直接書き換える純粋関数。
// ゲームのルールではないので src/game に置かない。reducer には { type: 'debug', apply } で渡す。
// 変えるものがなければ、受け取った save をそのまま返す。

import type { Save } from '../data/saveSchema.ts'
import type { Area } from '../data/schema.ts'
import { areaMonsterIds, lastStageIndex, stageAt } from '../game/stages.ts'

/** じぶんの HP を指定の値にする（危険時の案内や、負けの流れを確かめる） */
export function setPlayerHp(save: Save, hp: number): Save {
  if (save.run === null || save.run.hp === hp) return save
  return { ...save, run: { ...save.run, hp } }
}

/** てきの HP を指定の値にする（次の正解で倒せるように） */
export function setEnemyHp(save: Save, hp: number): Save {
  const battle = save.run?.battle
  if (save.run === null || battle === null || battle === undefined || battle.enemyHp === hp)
    return save
  return { ...save, run: { ...save.run, battle: { ...battle, enemyHp: hp } } }
}

/** 経験値を足す（レベルと呪文の表示を確かめる） */
export function addExp(save: Save, amount: number): Save {
  if (amount === 0) return save
  return { ...save, progress: { ...save.progress, exp: save.progress.exp + amount } }
}

/**
 * ボスの前（最後のステージで、ザコを全部倒したフィールド）へ。ザコの並びも最後のステージの体数にそろえる
 * （修復の検査で run が捨てられないように）
 */
export function skipToBoss(save: Save, area: Area): Save {
  const run = save.run
  const last = lastStageIndex(area)
  const stage = stageAt(area, last)
  if (run === null || stage === undefined) return save
  const zakoIds = Array.from(
    { length: stage.zakoCount },
    (_, i) => stage.monsterIds[i % stage.monsterIds.length] ?? area.bossId,
  )
  return {
    ...save,
    run: { ...run, stageIndex: last, zakoIds, defeatedCount: stage.zakoCount, battle: null },
  }
}

/**
 * まだクリアしていない最初のエリア（order の順）をクリア済みにする（地図の旗・道しるべ・たどった道・雲を確かめる。M14）。
 * 記録はステージごとに1回クリア・王冠1つ、エリアのモンスターは出会ったことにする（図鑑に記録があれば そのまま）。
 * 進行中の run は捨てる。全部クリア済みなら、そのまま
 */
export function clearNextArea(save: Save, areas: readonly Area[]): Save {
  const next = [...areas]
    .sort((a, b) => a.order - b.order)
    .find((a) => !save.progress.clearedAreaIds.includes(a.id))
  if (next === undefined) return save
  const stage = {
    clears: 1,
    bestCombo: 3,
    fewestQuestions: 8,
    noDamageClear: false,
    missions: [true, false, false],
  }
  const stages = Object.fromEntries(next.stages.slice(0, -1).map((_, i) => [String(i), stage]))
  const met = Object.fromEntries(
    areaMonsterIds(next).map((id) => [
      id,
      save.bestiary[id] ?? { status: 'met' as const, defeated: 1 },
    ]),
  )
  return {
    ...save,
    run: null,
    progress: { ...save.progress, clearedAreaIds: [...save.progress.clearedAreaIds, next.id] },
    records: { ...save.records, [next.id]: { clears: 1, stages, boss: stage } },
    bestiary: { ...save.bestiary, ...met },
  }
}
