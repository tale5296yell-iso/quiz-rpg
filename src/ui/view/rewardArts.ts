// 常時技は、実際に上乗せされた報酬を各戦闘で一度だけ祝う。
// かけらは合算・経験値は最大倍率で計算済み。同じ技の絵は一度にまとめる。
import type { Save } from '../../data/saveSchema.ts'
import type { AllyArt } from '../../game/balance.ts'
import type { GameContext } from '../../game/context.ts'
import { bossLossExp, defeatExp } from '../../game/growth.ts'
import { companionInfo, victoryRewards } from '../../game/party.ts'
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
  const run = save.run
  const battle = run?.battle
  if (!transition || transition.key !== playKey(save) || !run || !battle || run.legacySkills)
    return []
  // 道中は「次へ」を一度に二つ送るので、まとめ画面がない。とどめの札で配布の見込みを使う。
  const preview =
    battle.phase === 'result' && battle.enemyHp === 0 && !battle.isBoss && !battle.isTutorial
  const before = preview ? save : transition.from
  if (
    !before ||
    (!preview &&
      (before.run?.battle?.phase !== 'result' ||
        (battle.phase !== 'won' && battle.phase !== 'lost')))
  )
    return []
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  if (!monster || !area) return []
  const amount =
    battle.phase === 'lost'
      ? battle.isBoss
        ? bossLossExp(monster, before.run?.battle ?? battle, ctx.balance)
        : 0
      : defeatExp(monster, area, ctx.balance)
  // 配布前のレベル・進化と、ゲーム本体と同じ最大倍率・端数処理を使う。
  const rewards = victoryRewards(before, run.members, amount, ctx)
  const reserve = floorByRate(rewards.full, ctx.balance.party.notTakenExpRate)
  const party = new Set(run.members.map((m) => m.id))
  let fledgling = false
  let shootingStar = false
  for (const { id } of before.progress.companions) {
    if (party.has(id)) fledgling ||= rewards.forId(id) > rewards.full
    else shootingStar ||= rewards.forId(id) > reserve
  }
  const active: Partial<Record<AllyArt['n'], boolean>> = {
    かけら集め: save.events.some((e) => e.type === 'shardsGained' && e.reason === 'collector'),
    経験アップ: rewards.full > amount,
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
