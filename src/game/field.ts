// フィールド（run.battle が null。エリアの中を歩く場面）で止まるかどうか（design.md 3.1、M7 の D5）。
// 止まらないときは、画面が続けて advance を当てて次の戦闘へ進む。

import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { activeMembers, companionInfo } from './party.ts'
import { canCast, healAmount } from './spells.ts'
import { isLastStage, stageZakoDone } from './stages.ts'
import { FIELD_STOP_REASONS, type FieldStopReason } from './types.ts'

/**
 * フィールドで止まる理由（FIELD_STOP_REASONS の順。空なら止まらない）。
 * save はフィールドに入った後（run.battle が null）。
 * - hurt：気絶していない子の誰かが HP ≦ 最大HP − いやしの回復量 で、いやし を使える
 * - boss：次がボス（最後のステージのザコをすべて倒した）
 */
export function fieldStopReasons(save: Save, ctx: GameContext): FieldStopReason[] {
  const run = save.run
  if (run === null || run.battle !== null) return []
  const area = ctx.index.areaById.get(run.areaId)
  const hurt = activeMembers(run.members).some((m) => {
    const info = companionInfo(save, m.id, ctx)
    return info !== null && m.hp <= info.maxHp - healAmount(info.maxHp, ctx.balance)
  })
  const has: Record<FieldStopReason, boolean> = {
    hurt: hurt && canCast(save, 'iyashi', ctx),
    boss:
      area !== undefined &&
      isLastStage(area, run.stageIndex) &&
      stageZakoDone(area, run.stageIndex, run.defeatedCount),
  }
  return FIELD_STOP_REASONS.filter((reason) => has[reason])
}
