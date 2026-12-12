// エリアの中のステージ（M13 の D1〜D3）。純粋関数。
// ステージ＝ザコ数体のまとまり。最後のステージの奥にボス。番号は 0 始まり。

import type { AreaRecord, Save, StageRecord } from '../data/saveSchema.ts'
import type { Area, Stage } from '../data/schema.ts'

/** エリアのザコの一覧（ステージの monsterIds の和。ステージの順に、初めて出た順） */
export function areaZakoIds(area: Area): string[] {
  return [...new Set(area.stages.flatMap((s) => s.monsterIds))]
}

/** エリアのモンスター（ザコの一覧とボス。図鑑の数に使う） */
export function areaMonsterIds(area: Area): string[] {
  return [...new Set([...areaZakoIds(area), area.bossId])]
}

/**
 * エリアのレアモンスター（0か1要素。M16 の D3）。絵の先読み・/?art・コンテンツの検査では入れ、
 * 図鑑の数・入り口のそばのザコ・弱点の割合には入れない（呼び出し元ごとに決める）
 */
export function areaRareIds(area: Area): string[] {
  return area.rareMonsterId === undefined ? [] : [area.rareMonsterId]
}

/** そのモンスターがエリアのレアか（保存の形を変えないため、その都度求める。M16 の D3） */
export function isRareMonster(area: Area, monsterId: string): boolean {
  return area.rareMonsterId !== undefined && area.rareMonsterId === monsterId
}

/** 最後のステージ（ボスのステージ）の番号 */
export function lastStageIndex(area: Area): number {
  return area.stages.length - 1
}

export function stageAt(area: Area, index: number): Stage | undefined {
  return Number.isInteger(index) && index >= 0 ? area.stages[index] : undefined
}

export function isLastStage(area: Area, index: number): boolean {
  return index === lastStageIndex(area)
}

/**
 * 選べる一番奥のステージ。クリア済みのエリアは全部（保存を見ずに計算。M13 の D2）。
 * まだのエリアは、たどり着いた記録（なければステージ1）。ステージが減っても範囲の中に収める
 */
export function reachableStageIndex(save: Save, area: Area): number {
  const last = lastStageIndex(area)
  if (save.progress.clearedAreaIds.includes(area.id)) return last
  const reached = save.progress.reachedStage[area.id] ?? 0
  return Math.max(0, Math.min(reached, last))
}

/** run が今のステージのザコをすべて倒したか（次はステージクリアかボス） */
export function stageZakoDone(area: Area, stageIndex: number, defeatedCount: number): boolean {
  const stage = stageAt(area, stageIndex)
  return stage !== undefined && defeatedCount >= stage.zakoCount
}

/** ステージクリアの場面か（ボスのいないステージの最後のザコを倒した後。run.battle が won） */
export function isStageClearScene(save: Save, area: Area): boolean {
  const run = save.run
  if (run === null || run.battle === null) return false
  const { battle } = run
  return (
    battle.phase === 'won' &&
    !battle.isBoss &&
    !isLastStage(area, run.stageIndex) &&
    stageZakoDone(area, run.stageIndex, run.defeatedCount)
  )
}

/** ステージの中で、ボス（最後のステージ）かステージクリアまで残っているザコの数 */
export function zakoLeftInStage(area: Area, stageIndex: number, defeatedCount: number): number {
  const stage = stageAt(area, stageIndex)
  return stage === undefined ? 0 : Math.max(0, stage.zakoCount - defeatedCount)
}

/** エリアの最大コンボ（全ステージとボスのステージの記録の最大。記録がなければ 0。M13 の D4） */
export function areaBestCombo(record: AreaRecord | undefined): number {
  if (record === undefined) return 0
  const all = [...Object.values(record.stages), ...(record.boss === null ? [] : [record.boss])]
  return Math.max(0, ...all.map((r) => r.bestCombo))
}

/** ステージの記録（ボスのステージは boss の枠。まだなければ null） */
export function stageRecordOf(
  record: AreaRecord | undefined,
  area: Area,
  index: number,
): StageRecord | null {
  if (record === undefined) return null
  if (isLastStage(area, index)) return record.boss
  return record.stages[String(index)] ?? null
}

/**
 * ぬしのステージ（最後のステージ）では、そのエリアの ぬしを連れていかない（味方と敵に同じ子が並ばないように。
 * story.md 14.3 の T1。画面では「きょうは みてるよ」）。ほかのステージでは null
 */
export function watchingId(area: Area, stageIndex: number): string | null {
  return isLastStage(area, stageIndex) ? area.bossId : null
}

/**
 * そのステージで実際に連れていく顔ぶれ（party から 見ている ぬしを外す）。外して空になったら、
 * ぬしでない仲間を1匹（なった順）入れる（ぬしだけを連れて次のステージへ進んだときに、顔ぶれが空にならないように）
 */
export function stagePartyIds(
  party: readonly string[],
  ownedIds: readonly string[],
  area: Area,
  stageIndex: number,
): string[] {
  const watching = watchingId(area, stageIndex)
  if (watching === null) return [...party]
  const ids = party.filter((id) => id !== watching)
  if (ids.length > 0 || party.length === 0) return ids
  const other = ownedIds.find((id) => id !== watching)
  return other === undefined ? [] : [other]
}
