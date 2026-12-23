// ステータスの画面の判断（M10 の D9・C7、M19 の D12）。純粋関数。
// いそ は HP・MP・レベルを持たない（N1・N3・N6）。いその欄は覚えたスキル、仲間ごとの欄は顔・名前・Lv・HP・次の Lv まで・得意・スキル。

import type { Save } from '../../data/saveSchema.ts'
import type { Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { companionExp, companionInfo } from '../../game/party.ts'
import { levelProgress, nextLevelExp } from '../../game/progression.ts'
import { bestiarySummary } from '../../game/save.ts'
import { spellWaitAfterCast } from '../../game/spells.ts'
import { areaBestCombo } from '../../game/stages.ts'
import { SPELL_IDS, type SpellId } from '../../game/types.ts'
import { skillNameOf } from '../../text/allyArts.ts'

export type StatusMember = {
  readonly id: string
  readonly monster: Monster
  readonly level: number
  /** run があれば run の値、なければ最大値（ステージに入ると全快するので） */
  readonly hp: number
  readonly maxHp: number
  /** 今のレベルの中での経験値の進み（0〜1。上限のレベルなら 1） */
  readonly expRate: number
  /** 次のレベルまでの経験値（上限なら null） */
  readonly toNext: number | null
  /** つれている（前回の顔ぶれ） */
  readonly inParty: boolean
  /** スキルが進化した（M20 の K9） */
  readonly evolved: boolean
  /** スキルの段（進化した名前の数を選ぶ。M24 の D3） */
  readonly tier: number
  readonly skillName: string
}

export type StatusView = {
  /** いそ の スキル（覚える順）。まだのものは、覚えるのに要る ぬしの数 */
  readonly spells: readonly {
    readonly id: SpellId
    readonly learned: boolean
    readonly clears: number
    readonly cooldown: number
  }[]
  /** 仲間（なった順） */
  readonly members: readonly StatusMember[]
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
  const members = save.progress.companions.flatMap((c) => {
    const info = companionInfo(save, c.id, ctx)
    if (info === null) return []
    const exp = companionExp(save, c.id)
    const next = nextLevelExp(info.level, ctx.balance)
    const inRun = save.run?.members.find((m) => m.id === c.id)
    return [
      {
        id: c.id,
        monster: info.monster,
        level: info.level,
        hp: inRun?.hp ?? info.maxHp,
        maxHp: info.maxHp,
        evolved: info.evolved,
        tier: info.tier,
        skillName: skillNameOf(info),
        expRate: levelProgress(exp, ctx.balance),
        toNext: next === null ? null : Math.max(0, next - exp),
        inParty: save.progress.party.includes(c.id),
      },
    ]
  })
  const zukan = bestiarySummary(save, ctx.content)
  const bestCombo = Math.max(0, ...Object.values(save.records).map(areaBestCombo))
  return {
    spells,
    members,
    zukanMet: zukan.met,
    zukanTotal: zukan.total,
    zukanRare: zukan.rare,
    weaknessKnown: zukan.weaknessKnown,
    bestCombo,
  }
}
