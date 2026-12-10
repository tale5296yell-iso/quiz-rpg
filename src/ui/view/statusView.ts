// ステータスの画面の判断（M10 の D9・C7）。純粋関数。

import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { levelProgress } from '../../game/progression.ts'
import { bestiarySummary, playerStatus } from '../../game/save.ts'
import { areaBestCombo } from '../../game/stages.ts'
import { SPELL_IDS, type SpellId } from '../../game/types.ts'

export type StatusView = {
  readonly level: number
  /** run があれば run の値、なければ最大値（エリアに入ると全快するので） */
  readonly hp: number
  readonly maxHp: number
  readonly mp: number
  readonly maxMp: number
  readonly exp: number
  /** 今のレベルの中での経験値の進み（0〜1。上限のレベルなら 1） */
  readonly expRate: number
  /** 次のレベルまでの経験値（上限なら null） */
  readonly toNext: number | null
  /** 呪文（覚える順）。まだのものは覚える Lv を出す */
  readonly spells: readonly {
    readonly id: SpellId
    readonly learned: boolean
    readonly level: number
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
  const status = playerStatus(save, ctx.balance)
  const next = status.nextLevelExp
  const expRate = levelProgress(status.exp, ctx.balance)
  const spells = SPELL_IDS.map((id) => {
    const level = ctx.balance.spells[id].learnLevel
    return { id, level, learned: level <= status.level }
  }).sort((a, b) => a.level - b.level)
  const zukan = bestiarySummary(save, ctx.content)
  const bestCombo = Math.max(0, ...Object.values(save.records).map(areaBestCombo))
  return {
    level: status.level,
    hp: save.run?.hp ?? status.maxHp,
    maxHp: status.maxHp,
    mp: save.run?.mp ?? status.maxMp,
    maxMp: status.maxMp,
    exp: status.exp,
    expRate,
    toNext: next === null ? null : Math.max(0, next - status.exp),
    spells,
    zukanMet: zukan.met,
    zukanTotal: zukan.total,
    zukanRare: zukan.rare,
    weaknessKnown: zukan.weaknessKnown,
    bestCombo,
  }
}
