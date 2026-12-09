// フィールド（run.battle が null。エリアの中を歩く場面）で止まるかどうか（design.md 3.1、M7 の D5）。
// 止まらないときは、画面が続けて advance を当てて次の戦闘へ進む。

import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { playerLevel } from './progression.ts'
import { canCast, healAmount } from './spells.ts'
import { isLastStage, stageZakoDone } from './stages.ts'
import { FIELD_STOP_REASONS, type FieldStopReason, type SpellId } from './types.ts'

/**
 * フィールドで止まる理由（FIELD_STOP_REASONS の順。空なら止まらない）。
 * save はフィールドに入った後（run.battle が null）。learned は直前の決着で覚えた呪文。
 * - hurt：HP ≦ 最大HP − いやしの回復量 で、いやし を唱えられる（MP がなければ止めない）
 * - learned：呪文を覚えた
 * - boss：次がボス（最後のステージのザコをすべて倒した）
 */
export function fieldStopReasons(
  save: Save,
  learned: readonly SpellId[],
  ctx: GameContext,
): FieldStopReason[] {
  const run = save.run
  if (run === null || run.battle !== null) return []
  const area = ctx.index.areaById.get(run.areaId)
  const { maxHp } = playerLevel(save.progress.exp, ctx.balance)
  const has: Record<FieldStopReason, boolean> = {
    hurt: run.hp <= maxHp - healAmount(maxHp, ctx.balance) && canCast(save, 'iyashi', ctx),
    learned: learned.length > 0,
    boss:
      area !== undefined &&
      isLastStage(area, run.stageIndex) &&
      stageZakoDone(area, run.stageIndex, run.defeatedCount),
  }
  return FIELD_STOP_REASONS.filter((reason) => has[reason])
}
