// ステージ一覧の画面の判断（M13 の D4）。純粋関数。
// 地図の入り口を押すと、エリアの窓の代わりにこの画面へ切り替わる。たどり着いたステージまで選べ、最初は一番奥が選ばれている。
// ステージは縦に並べたカードで見せる（ユーザーの指摘で、道のように並べた丸い札から改めた）

import type { Save, StageRecord } from '../../data/saveSchema.ts'
import type { Area } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { canExit } from '../../game/run.ts'
import {
  isLastStage,
  isStageClearScene,
  reachableStageIndex,
  stageRecordOf,
} from '../../game/stages.ts'
import type { GenreId } from '../../game/types.ts'
import { areaBestiary, type NextGoal, nextGoal } from './mapView.ts'

export type StageChip = {
  readonly index: number
  /** 最後のステージ（奥にボス） */
  readonly boss: boolean
  /** 道の絵（art.json の backdrops のキー。なければ undefined） */
  readonly field: string | undefined
  /** 選べる（たどり着いた所まで。クリア済みのエリアは全部） */
  readonly reachable: boolean
  /** クリアの旗（記録がある、またはエリアをクリア済み） */
  readonly cleared: boolean
  /** ノーダメージでクリアした */
  readonly noDamage: boolean
  /** 次に遊ぶステージ（たどり着いた一番奥で、まだクリアしていない） */
  readonly next: boolean
  readonly record: StageRecord | null
}

export type StageSelectView = {
  readonly area: Area
  /** テーマのジャンル（「○○に よわい モンスターが おおい みたい」） */
  readonly theme: readonly GenreId[]
  /** つぎの目標（クリア済みのエリアだけ） */
  readonly goal: NextGoal | null
  readonly clears: number
  readonly zukan: ReturnType<typeof areaBestiary>
  readonly stages: readonly StageChip[]
  /** 最初に選んでおくステージ（このエリアに進行中の run があればそのステージ、なければ一番奥） */
  readonly defaultIndex: number
  /** このエリアに進行中の run があるときの、そのステージ */
  readonly runStageIndex: number | null
  /** ほかのエリアに進行中の run があって入れない */
  readonly blocked: boolean
}

export function stageSelectView(save: Save, area: Area, ctx: GameContext): StageSelectView {
  const areaCleared = save.progress.clearedAreaIds.includes(area.id)
  const reachable = reachableStageIndex(save, area)
  const record = save.records[area.id]
  const runHere = save.run !== null && save.run.areaId === area.id
  const runStageIndex = runHere && save.run !== null ? save.run.stageIndex : null
  const stages = area.stages.map((stage, index): StageChip => {
    const rec = stageRecordOf(record, area, index)
    const cleared = rec !== null || areaCleared
    return {
      index,
      boss: isLastStage(area, index),
      field: stage.field,
      reachable: index <= reachable,
      cleared,
      noDamage: rec?.noDamageClear ?? false,
      next: index === reachable && !cleared,
      record: rec,
    }
  })
  return {
    area,
    theme: area.theme,
    goal: areaCleared ? nextGoal(save, area, ctx) : null,
    clears: record?.clears ?? 0,
    zukan: areaBestiary(area, save),
    stages,
    defaultIndex: runStageIndex ?? reachable,
    runStageIndex,
    blocked: save.run !== null && !runHere,
  }
}

/**
 * 選んだステージの主なボタン。
 * - continue：このエリアの run のステージ（［続きから］）
 * - enter：新しく入る（［行く！］）。run が別のステージにあれば、出てから入る（switch）
 * - none：押せない（まだ行けない・ほかのエリアの冒険が続いている・決着の結果表示で出られない）
 */
export type StageAction = 'continue' | 'enter' | 'switch' | 'none'

export function stageAction(view: StageSelectView, selected: number, save: Save): StageAction {
  const chip = view.stages[selected]
  if (chip === undefined || view.blocked) return 'none'
  if (view.runStageIndex === selected) return 'continue'
  if (!chip.reachable) return 'none'
  if (view.runStageIndex === null) return 'enter'
  return canExit(save) ? 'switch' : 'none'
}

/** ステージクリアの画面のまとめ（倒した数と、このステージでもらった経験値。ステージクリアの場面でなければ null） */
export function stageClearSummary(
  save: Save,
  ctx: GameContext,
): { readonly defeated: number; readonly exp: number } | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined || !isStageClearScene(save, area)) return null
  // ザコの経験値は倒せば必ず付くので、このステージのザコの経験値の和（M13 の D4）
  const exp = run.zakoIds.reduce((sum, id) => sum + (ctx.index.monsterById.get(id)?.exp ?? 0), 0)
  return { defeated: run.defeatedCount, exp }
}
