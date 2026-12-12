// 図鑑の画面の判断（M10 の D10・design.md 4.9・5.5）。純粋関数。
// 説明文は、弱点が分かった後だけ読める（出会った時点で見せると、ボスの弱点が自明になり、みやぶる の価値が消える）。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import { unlockedAreaIds } from '../../game/progression.ts'
import { areaMonsterIds, areaRareIds } from '../../game/stages.ts'
import type { GenreId } from '../../game/types.ts'

export type ZukanState = 'unseen' | 'met' | 'weaknessKnown'

export type ZukanEntry = {
  readonly monster: Monster
  readonly state: ZukanState
  readonly isBoss: boolean
  /** エリアのレアモンスター（金の枠。M16 の D3） */
  readonly isRare: boolean
  readonly defeated: number
  /** 仲間になっている（一覧の札。仲間は一度なったら外れない） */
  readonly isMate: boolean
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
  /** レアモンスター（ページの最後に金の枠で。上の数には入れず、別に数える。M16 の D3） */
  readonly rare: readonly ZukanEntry[]
  readonly rareMet: number
  /** 仲間の数と、仲間になる子の数（レアも入れた、タイルの数） */
  readonly mates: number
  readonly mateTotal: number
}

export function zukanEntry(
  monster: Monster,
  isBoss: boolean,
  save: Save,
  isRare = false,
): ZukanEntry {
  const record = save.bestiary[monster.id]
  const state: ZukanState = record === undefined ? 'unseen' : record.status
  const known = state === 'weaknessKnown'
  return {
    monster,
    state,
    isBoss,
    isRare,
    defeated: record?.defeated ?? 0,
    isMate: save.progress.companions.some((c) => c.id === monster.id),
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
  // まだ行けないエリアのページは出さない（地図で名前を伏せるのとそろえる。M14 の D16・M16 の実装レビュー）
  const unlocked = unlockedAreaIds(areas, save.progress.clearedAreaIds)
  return [...areas]
    .filter((area) => unlocked.includes(area.id))
    .sort((a, b) => a.order - b.order)
    .map((area) => {
      const ids = areaMonsterIds(area)
      const entries = ids.flatMap((id) => {
        const monster = monsterById.get(id)
        return monster === undefined ? [] : [zukanEntry(monster, id === area.bossId, save)]
      })
      const rare = areaRareIds(area).flatMap((id) => {
        const monster = monsterById.get(id)
        return monster === undefined ? [] : [zukanEntry(monster, false, save, true)]
      })
      return {
        area,
        met: entries.filter((e) => e.state !== 'unseen').length,
        weaknessKnown: entries.filter((e) => e.state === 'weaknessKnown').length,
        total: entries.length,
        entries,
        rare,
        rareMet: rare.filter((e) => e.state !== 'unseen').length,
        mates: [...entries, ...rare].filter((e) => e.isMate).length,
        mateTotal: entries.length + rare.length,
      }
    })
}
