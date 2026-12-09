// 図鑑の画面の判断（M10 の D10・design.md 4.9・5.5）。純粋関数。
// 説明文は、弱点が分かった後だけ読める（出会った時点で見せると、ボスの弱点が自明になり、みやぶる の価値が消える）。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import { areaMonsterIds } from '../../game/stages.ts'
import type { GenreId } from '../../game/types.ts'

export type ZukanState = 'unseen' | 'met' | 'weaknessKnown'

export type ZukanEntry = {
  readonly monster: Monster
  readonly state: ZukanState
  readonly isBoss: boolean
  readonly defeated: number
  /** 弱点（分かっていなければ null） */
  readonly weakness: GenreId | null
  /** 説明文（弱点が分かった後だけ。分かる前は null） */
  readonly description: string | null
}

export type ZukanArea = {
  readonly area: Area
  readonly met: number
  readonly weaknessKnown: number
  readonly total: number
  /** ザコ（areas.json の並び）→ ボス */
  readonly entries: readonly ZukanEntry[]
}

export function zukanEntry(monster: Monster, isBoss: boolean, save: Save): ZukanEntry {
  const record = save.bestiary[monster.id]
  const state: ZukanState = record === undefined ? 'unseen' : record.status
  const known = state === 'weaknessKnown'
  return {
    monster,
    state,
    isBoss,
    defeated: record?.defeated ?? 0,
    weakness: known ? monster.weakness : null,
    description: known ? monster.description : null,
  }
}

/** エリアごとの図鑑（エリアの order の順） */
export function zukanAreas(
  areas: readonly Area[],
  monsterById: ReadonlyMap<string, Monster>,
  save: Save,
): ZukanArea[] {
  return [...areas]
    .sort((a, b) => a.order - b.order)
    .map((area) => {
      const ids = areaMonsterIds(area)
      const entries = ids.flatMap((id) => {
        const monster = monsterById.get(id)
        return monster === undefined ? [] : [zukanEntry(monster, id === area.bossId, save)]
      })
      return {
        area,
        met: entries.filter((e) => e.state !== 'unseen').length,
        weaknessKnown: entries.filter((e) => e.state === 'weaknessKnown').length,
        total: entries.length,
        entries,
      }
    })
}
