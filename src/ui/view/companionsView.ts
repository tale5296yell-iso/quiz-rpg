// 仲間の一覧の画面の判断（M20 の D8）。純粋関数。
// エリアの見出しごとに、そのエリアの子（ザコ・レア・ぬし）を、仲間になった順に並べる。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { companionInfo } from '../../game/party.ts'
import { nextLevelExp } from '../../game/progression.ts'
import { areaMonsterIds, areaRareIds } from '../../game/stages.ts'

export type CompanionCard = {
  readonly id: string
  readonly monster: Monster
  readonly level: number
  readonly maxHp: number
  readonly bond: 1 | 2 | 3
  /** 次の★まで あと何回 来ればよいか（★3 なら null） */
  readonly nextBondIn: number | null
  /** 次の Lv まで あと何（最高 Lv なら null） */
  readonly toNext: number | null
  readonly evolved: boolean
  /** つれていく顔ぶれに入っている */
  readonly inParty: boolean
}

export type CompanionsView = {
  readonly shards: number
  readonly count: number
  readonly groups: readonly { readonly area: Area; readonly cards: readonly CompanionCard[] }[]
}

export function companionsView(save: Save, ctx: GameContext): CompanionsView {
  const { star2Visits, star3Visits } = ctx.balance.bond
  const owned = save.progress.companions
  const placed = new Set<string>()
  const groups = ctx.content.areas.flatMap((area) => {
    const ids = new Set([...areaMonsterIds(area), ...areaRareIds(area)])
    const cards = owned.flatMap((c) => {
      if (!ids.has(c.id) || placed.has(c.id)) return []
      const info = companionInfo(save, c.id, ctx)
      if (info === null) return []
      placed.add(c.id)
      const next = nextLevelExp(info.level, ctx.balance)
      return [
        {
          id: c.id,
          monster: info.monster,
          level: info.level,
          maxHp: info.maxHp,
          bond: info.bond,
          nextBondIn:
            info.bond >= 3 ? null : (info.bond === 1 ? star2Visits : star3Visits) - info.visits,
          toNext: next === null ? null : Math.max(0, next - c.exp),
          evolved: info.evolved,
          inParty: save.progress.party.includes(c.id),
        },
      ]
    })
    return cards.length === 0 ? [] : [{ area, cards }]
  })
  return { shards: save.progress.shards, count: owned.length, groups }
}
