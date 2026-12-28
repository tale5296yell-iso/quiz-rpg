// 主人公の冒険の記録とスキル。仲間の成長とHPは companionsView で計算する。

import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { bestiarySummary } from '../../game/save.ts'
import { spellWaitAfterCast } from '../../game/spells.ts'
import { areaBestCombo } from '../../game/stages.ts'
import { SPELL_IDS, type SpellId } from '../../game/types.ts'

export type StatusView = {
  /** いそ の スキル（覚える順）。まだのものは、覚えるのに要る ぬしの数 */
  readonly spells: readonly {
    readonly id: SpellId
    readonly learned: boolean
    readonly clears: number
    readonly cooldown: number
  }[]
  readonly zukanMet: number
  readonly zukanTotal: number
  /** レアモンスター（全体の数には入れず、別に数える。レアのないコンテンツでは total 0。M16 の D3） */
  readonly zukanRare: { readonly met: number; readonly total: number }
  readonly weaknessKnown: number
  /** エリアの記録の中の さいだい コンボ */
  readonly bestCombo: number
}

export function statusView(save: Save, ctx: GameContext): StatusView {
  const clears = save.progress.clearedAreaIds.length
  const spells = SPELL_IDS.map((id) => {
    const need = ctx.balance.spells[id].learnAfterClears
    return {
      id,
      clears: need,
      learned: need <= clears,
      cooldown: spellWaitAfterCast(save, id, ctx.balance),
    }
  }).sort((a, b) => a.clears - b.clears)
  const zukan = bestiarySummary(save, ctx.content)
  const bestCombo = Math.max(0, ...Object.values(save.records).map(areaBestCombo))
  return {
    spells,
    zukanMet: zukan.met,
    zukanTotal: zukan.total,
    zukanRare: zukan.rare,
    weaknessKnown: zukan.weaknessKnown,
    bestCombo,
  }
}
