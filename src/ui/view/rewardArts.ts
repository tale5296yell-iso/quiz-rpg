// 常時技は、実際に上乗せされた報酬をクリア時に一度だけ祝う。
// かけらは合算・経験値は最大倍率で計算済み。同じ技の絵は一度にまとめる。
import type { Save } from '../../data/saveSchema.ts'
import type { AllyArt } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import { defeatExp } from '../../game/growth.ts'
import { companionInfo } from '../../game/party.ts'
import { floorByRate } from '../../game/rate.ts'
import { skillNameOf } from '../../text/allyArts.ts'
import { playKey, type Transition } from '../state/appState.ts'

export type RewardArt = {
  readonly name: AllyArt['n']
  readonly label: string
}

export function rewardArts(
  save: Save,
  transition: Transition | null,
  ctx: GameContext,
): RewardArt[] {
  const before = transition?.from
  const run = save.run
  if (
    !before ||
    transition.key !== playKey(save) ||
    before.run?.battle?.phase !== 'result' ||
    run?.battle?.phase !== 'won' ||
    run.legacySkills ||
    !save.events.some(
      (e) => e.type === 'stageCleared' || e.type === 'areaCleared' || e.type === 'trainingCleared',
    )
  )
    return []
  const monster = ctx.index.monsterById.get(run.battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  if (!monster || !area) return []

  // 決着後のレベル・★を使って倍率を推測しない。実際の経験値差と今回の配布額を比べる。
  const common = save.events.find((e) => e.type === 'expGained' && e.reason === 'victory')
  const full = common?.type === 'expGained' ? common.amount : 0
  const base = defeatExp(monster, area, ctx.balance)
  const reserve = floorByRate(full, ctx.balance.party.notTakenExpRate)
  const previous = new Map(before.progress.companions.map((c) => [c.id, c.exp]))
  const party = new Set(run.members.map((m) => m.id))
  let fledgling = false
  let shootingStar = false
  for (const c of save.progress.companions) {
    const start = previous.get(c.id)
    if (start === undefined || !full) continue
    if (party.has(c.id)) fledgling ||= c.exp - start > full
    else shootingStar ||= c.exp - start > reserve
  }
  const active: Partial<Record<AllyArt['n'], boolean>> = {
    かけら集め: save.events.some((e) => e.type === 'shardsGained' && e.reason === 'collector'),
    経験アップ: full > base,
    巣立ち: fledgling,
    流れ星: shootingStar,
  }
  const arts = new Map<AllyArt['n'], RewardArt>()
  for (const { id } of run.members) {
    const info = companionInfo(before, id, ctx)
    if (!info?.art) continue
    const name = info.art.n
    if (active[name]) {
      arts.set(name, { name, label: skillNameOf(info) })
    }
  }
  return [...arts.values()]
}
